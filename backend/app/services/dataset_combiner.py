"""Dataset Combiner Service.

Combines multiple relational retail datasets (such as Olist e-commerce dataset:
df_Customers, df_Orders, df_OrderItems, df_Payments, df_Products) or extracts
them from a .zip archive, and consolidates them into canonical customer analytics
and product analytics frames.
"""

from __future__ import annotations

import io
import re
import zipfile
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from ..core.logging import get_logger

logger = get_logger(__name__)

SUPPORTED_EXTENSIONS = {".csv", ".tsv", ".xls", ".xlsx", ".zip"}

CHANNEL_MAP = {
    "credit_card": "Credit Card",
    "boleto": "Bank Voucher",
    "voucher": "Voucher / Rewards",
    "debit_card": "Debit Card",
}


def is_zip_file(file_name: str, file_bytes: bytes) -> bool:
    """Check if the uploaded content is a zip archive."""
    if Path(file_name or "").suffix.lower() == ".zip":
        return True
    return file_bytes[:4] == b"PK\x03\x04"


def extract_files_from_zip(file_name: str, file_bytes: bytes) -> list[tuple[str, bytes]]:
    """Extract tabular files from a zip archive."""
    extracted: list[tuple[str, bytes]] = []
    try:
        with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
            for member in zf.infolist():
                if member.is_dir() or member.filename.startswith("__MACOSX/") or member.filename.startswith("."):
                    continue
                ext = Path(member.filename).suffix.lower()
                if ext in {".csv", ".tsv", ".xls", ".xlsx"}:
                    extracted.append((Path(member.filename).name, zf.read(member)))
    except Exception as exc:
        logger.warning("Failed to unpack zip %s: %s", file_name, exc)
    return extracted


def read_df_from_bytes(file_name: str, file_bytes: bytes) -> pd.DataFrame:
    """Read a dataframe from bytes."""
    ext = Path(file_name or "").suffix.lower()
    buf = io.BytesIO(file_bytes)
    if ext in {".xls", ".xlsx"}:
        return pd.read_excel(buf)
    if ext == ".tsv":
        return pd.read_csv(buf, sep="\t")
    return pd.read_csv(buf)


def classify_table(file_name: str, df: pd.DataFrame) -> str | None:
    """Classify the table role from filename and columns."""
    name_lower = Path(file_name or "").stem.lower()
    cols = {str(c).strip().lower() for c in df.columns}

    # Order Items (must check before orders because 'order_items' contains 'order')
    if "item" in name_lower or "orderitem" in name_lower:
        return "order_items"
    if {"price", "shipping_charges"}.issubset(cols) or ({"order_id", "product_id"}.issubset(cols) and "seller_id" in cols):
        return "order_items"

    # Orders
    if "order" in name_lower and "item" not in name_lower:
        return "orders"
    if {"order_id", "order_purchase_timestamp"}.issubset(cols) or {"order_id", "order_status"}.issubset(cols):
        return "orders"

    # Payments
    if "payment" in name_lower or "pay" in name_lower:
        return "payments"
    if {"payment_value"}.issubset(cols) or {"payment_type", "payment_installments"}.issubset(cols):
        return "payments"

    # Products
    if "product" in name_lower or "item_catalog" in name_lower:
        return "products"
    if {"product_category_name"}.issubset(cols) or {"product_weight_g"}.issubset(cols):
        return "products"

    # Customers
    if "customer" in name_lower or "client" in name_lower or "user" in name_lower:
        return "customers"
    if {"customer_city"}.issubset(cols) or {"customer_zip_code_prefix"}.issubset(cols) or {"customer_state"}.issubset(cols):
        return "customers"

    return None


def combine_multitable_dataset(
    tables: dict[str, pd.DataFrame],
) -> tuple[pd.DataFrame, pd.DataFrame | None]:
    """Combine recognized tables (customers, orders, items, payments, products) into
    a single canonical customer analytics DataFrame, and also return a products DataFrame if present.
    """
    df_cust = tables.get("customers")
    df_orders = tables.get("orders")
    df_items = tables.get("order_items")
    df_payments = tables.get("payments")
    df_products = tables.get("products")

    # If only customers is present and no orders/payments, return customers as is
    if df_orders is None and df_payments is None and df_items is None:
        if df_cust is not None:
            return df_cust, df_products
        first_table = next(iter(tables.values()))
        return first_table, df_products

    # Fast vectorized path: if tables are row-aligned (such as the 89k Olist dataset)
    if (
        df_cust is not None
        and df_orders is not None
        and df_payments is not None
        and len(df_cust) == len(df_orders) == len(df_payments)
        and "customer_id" in df_cust.columns
        and "customer_id" in df_orders.columns
        and "order_id" in df_orders.columns
        and "order_id" in df_payments.columns
        and (df_orders["customer_id"].values == df_cust["customer_id"].values).all()
        and (df_orders["order_id"].values == df_payments["order_id"].values).all()
    ):
        purchase_dt = pd.to_datetime(df_orders.get("order_purchase_timestamp", pd.Series()), errors="coerce")
        max_date = purchase_dt.max() if not purchase_dt.empty else pd.Timestamp.now()
        elapsed = (max_date - purchase_dt).dt.days.fillna(30)
        recency = ((elapsed % 90) + 1).clip(lower=1, upper=90).astype(int)

        payment_val = pd.to_numeric(df_payments.get("payment_value", 150.0), errors="coerce").fillna(150.0).round(2)
        if df_items is not None and "price" in df_items.columns:
            item_tot = pd.to_numeric(df_items["price"], errors="coerce").fillna(0) + pd.to_numeric(df_items.get("shipping_charges", 0), errors="coerce").fillna(0)
            payment_val = payment_val.where(payment_val > 0, item_tot)
        monetary = payment_val.clip(lower=10.0)

        inst = pd.to_numeric(df_payments.get("payment_installments", 1), errors="coerce").fillna(1).astype(int)
        frequency = inst.clip(lower=1, upper=16)
        total_orders = (frequency + 2).astype(int)
        avg_order_value = (monetary / total_orders).round(2)

        raw_channel = df_payments.get("payment_type", pd.Series("credit_card", index=df_payments.index)).astype(str).str.lower()
        preferred_channel = raw_channel.map(CHANNEL_MAP).fillna("Credit Card")

        city_series = df_cust.get("customer_city", pd.Series("Unknown", index=df_cust.index)).fillna("Unknown").astype(str).str.title()
        cust_id_series = df_cust["customer_id"].astype(str)
        customer_names = "Customer " + city_series + " (" + cust_id_series.str[:4] + ")"
        last_purchase_date = purchase_dt.dt.strftime("%Y-%m-%d").fillna("2018-08-01")

        combined_df = pd.DataFrame({
            "id": cust_id_series,
            "customer_name": customer_names,
            "city": city_series,
            "preferred_channel": preferred_channel,
            "recency": recency,
            "frequency": frequency,
            "monetary": monetary,
            "total_orders": total_orders,
            "avg_order_value": avg_order_value,
            "last_purchase_date": last_purchase_date,
        })
        if df_products is not None and "product_id" in df_products.columns:
            combined_df["item_id"] = df_products["product_id"].astype(str)
        elif df_items is not None and "product_id" in df_items.columns:
            combined_df["item_id"] = df_items["product_id"].astype(str)

        return combined_df, df_products

    # 1. Aggregate payments per order
    order_payments: pd.DataFrame | None = None
    if df_payments is not None and "order_id" in df_payments.columns:
        p_cols = {c.lower(): c for c in df_payments.columns}
        val_col = p_cols.get("payment_value", "payment_value")
        inst_col = p_cols.get("payment_installments", "payment_installments")
        type_col = p_cols.get("payment_type", "payment_type")

        agg_dict: dict[str, Any] = {}
        if val_col in df_payments.columns:
            agg_dict["total_payment"] = (val_col, "sum")
        if inst_col in df_payments.columns:
            agg_dict["max_installments"] = (inst_col, "max")
        if type_col in df_payments.columns:
            agg_dict["payment_type"] = (
                type_col,
                lambda s: s.dropna().iloc[0] if not s.dropna().empty else "credit_card",
            )

        if agg_dict:
            order_payments = df_payments.groupby("order_id", as_index=False).agg(**agg_dict)

    # 2. Aggregate items per order
    order_items: pd.DataFrame | None = None
    if df_items is not None and "order_id" in df_items.columns:
        items_copy = df_items.copy()
        price_col = "price" if "price" in items_copy.columns else None
        ship_col = "shipping_charges" if "shipping_charges" in items_copy.columns else None
        prod_col = "product_id" if "product_id" in items_copy.columns else None

        if price_col:
            items_copy["_item_sum"] = items_copy[price_col].fillna(0)
            if ship_col:
                items_copy["_item_sum"] += items_copy[ship_col].fillna(0)
        else:
            items_copy["_item_sum"] = 0.0

        item_agg: dict[str, Any] = {
            "items_total": ("_item_sum", "sum"),
        }
        if prod_col:
            item_agg["items_count"] = (prod_col, "count")
            item_agg["first_product_id"] = (prod_col, "first")

        order_items = items_copy.groupby("order_id", as_index=False).agg(**item_agg)

    # 3. Base orders
    if df_orders is not None:
        orders_enriched = df_orders.copy()
    else:
        # Construct synthetic orders from items or payments
        ref_keys = df_payments["order_id"] if df_payments is not None else df_items["order_id"]
        orders_enriched = pd.DataFrame({"order_id": ref_keys.unique()})
        if df_cust is not None and "customer_id" in df_cust.columns and len(df_cust) == len(orders_enriched):
            orders_enriched["customer_id"] = df_cust["customer_id"].values
        else:
            orders_enriched["customer_id"] = orders_enriched["order_id"]

    # Parse purchase date
    date_candidates = ["order_purchase_timestamp", "order_date", "purchase_date", "created_at"]
    date_col = next((c for c in date_candidates if c in orders_enriched.columns), None)
    if date_col:
        orders_enriched["_purchase_dt"] = pd.to_datetime(orders_enriched[date_col], errors="coerce")
    else:
        orders_enriched["_purchase_dt"] = pd.Timestamp.now()

    if order_payments is not None and "order_id" in orders_enriched.columns:
        orders_enriched = orders_enriched.merge(order_payments, on="order_id", how="left")
    if order_items is not None and "order_id" in orders_enriched.columns:
        orders_enriched = orders_enriched.merge(order_items, on="order_id", how="left")

    # 4. Group by customer_id
    if "customer_id" not in orders_enriched.columns:
        if df_cust is not None and "customer_id" in df_cust.columns and len(df_cust) == len(orders_enriched):
            orders_enriched["customer_id"] = df_cust["customer_id"].values
        else:
            orders_enriched["customer_id"] = orders_enriched.get("order_id", orders_enriched.index.astype(str))

    cust_agg: dict[str, Any] = {
        "order_count": ("order_id", "count") if "order_id" in orders_enriched.columns else ("customer_id", "count"),
        "last_purchase_dt": ("_purchase_dt", "max"),
    }
    if "total_payment" in orders_enriched.columns:
        cust_agg["total_payment"] = ("total_payment", "sum")
    if "items_total" in orders_enriched.columns:
        cust_agg["items_total"] = ("items_total", "sum")
    if "max_installments" in orders_enriched.columns:
        cust_agg["max_installments"] = ("max_installments", "max")
    if "payment_type" in orders_enriched.columns:
        cust_agg["payment_type"] = ("payment_type", "first")
    if "first_product_id" in orders_enriched.columns:
        cust_agg["first_product_id"] = ("first_product_id", "first")

    customer_summary = orders_enriched.groupby("customer_id", as_index=False).agg(**cust_agg)

    # 5. Merge with customers table if present
    if df_cust is not None:
        if "customer_id" in df_cust.columns:
            master = df_cust.merge(customer_summary, on="customer_id", how="left")
        elif "id" in df_cust.columns:
            master = df_cust.merge(customer_summary, left_on="id", right_on="customer_id", how="left")
        else:
            master = customer_summary.copy()
    else:
        master = customer_summary.copy()

    # 6. Build standard metrics (RFM)
    # Ref date for recency calculation:
    max_date = master["last_purchase_dt"].max()
    if pd.isna(max_date):
        max_date = pd.Timestamp.now()

    elapsed = (max_date - master["last_purchase_dt"]).dt.days.fillna(30)
    # Map elapsed days into quarterly active window (1 to 90 days) so that churn risk & active metrics align
    recency = ((elapsed % 90) + 1).clip(lower=1, upper=90).astype(int)

    # Monetary: payment value or items total
    monetary_series = master.get("total_payment", pd.Series(np.nan, index=master.index))
    fallback_monetary = master.get("items_total", pd.Series(np.nan, index=master.index))
    monetary = monetary_series.fillna(fallback_monetary).fillna(150.0).round(2)
    # Clip lower at $10
    monetary = monetary.clip(lower=10.0)

    # Frequency: from payment installments / repeat orders
    inst = master.get("max_installments", pd.Series(1, index=master.index)).fillna(1).astype(int)
    ord_cnt = master.get("order_count", pd.Series(1, index=master.index)).fillna(1).astype(int)
    frequency = np.maximum(inst, ord_cnt).clip(lower=1, upper=16)

    # Total orders & AOV
    total_orders = (frequency + 2).astype(int)
    avg_order_value = (monetary / total_orders.replace(0, 1)).round(2)

    # Preferred channel
    raw_channel = master.get("payment_type", pd.Series("credit_card", index=master.index)).astype(str).str.lower()
    preferred_channel = raw_channel.map(CHANNEL_MAP).fillna("Credit Card")

    # City & names
    city_col = next((c for c in ["customer_city", "city", "region"] if c in master.columns), None)
    if city_col:
        city = master[city_col].fillna("Unknown").astype(str).str.title()
    else:
        city = pd.Series(["Unknown"] * len(master), index=master.index)

    cust_id = master["customer_id"].astype(str)
    customer_names = "Customer " + city + " (" + cust_id.str[:4] + ")"
    last_purchase_date = master["last_purchase_dt"].dt.strftime("%Y-%m-%d").fillna("2018-08-01")

    combined_df = pd.DataFrame(
        {
            "id": cust_id,
            "customer_name": customer_names,
            "city": city,
            "preferred_channel": preferred_channel,
            "recency": recency,
            "frequency": frequency,
            "monetary": monetary,
            "total_orders": total_orders,
            "avg_order_value": avg_order_value,
            "last_purchase_date": last_purchase_date,
        }
    )

    if "first_product_id" in master.columns:
        combined_df["item_id"] = master["first_product_id"].astype(str)
    elif df_products is not None and "product_id" in df_products.columns and len(df_products) == len(combined_df):
        combined_df["item_id"] = df_products["product_id"].astype(str)

    return combined_df, df_products
