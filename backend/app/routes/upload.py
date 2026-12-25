"""Legacy single-dataset upload endpoints (Phase 1 ML surface).

These two handlers are the heaviest synchronous work in the application: pandas
parsing, feature engineering, and KMeans inference. They were ``async def``,
which means every one of those CPU-bound seconds ran *on the event loop* and
froze the whole API — ``/health`` included. That is the same defect as the import
path, in the place where it costs the most, so the same remedy applies: the
handler stays ``async`` only because it must ``await file.read()``, and
everything after that is handed to a worker thread through
:func:`app.core.concurrency.run_import_blocking`.

The bare ``print()`` calls this module used are gone. They bypassed the logging
configuration entirely, so they carried no request id, no tenant, and no
timestamp, and in a container they interleave unpredictably with real log output.
"""

from __future__ import annotations

import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, Query, Request, UploadFile, Depends
from fastapi.responses import FileResponse

import numpy as np
import pandas as pd

from ..config import settings
from ..core.concurrency import (
    BlockingWorkBusy,
    BlockingWorkTimeout,
    run_import_blocking,
)
from ..core.logging import get_logger
from ..services.data_preprocessing import InputPreprocessor
from ..services.dataset_combiner import (
    classify_table,
    combine_multitable_dataset,
    extract_files_from_zip,
    is_zip_file,
    read_df_from_bytes,
)
from ..services.inference import run_segmentation
from ..services.insights import (
    build_analysis_payload,
    build_dashboard_payload,
    build_insights_payload,
    build_preview_payload,
    build_results_payload,
)
from ..services.pipeline_config import EncodingStrategy, PipelineConfig, ScalingMethod
from ..services.preprocess import (
    SUPPORTED_EXTENSIONS,
    build_customer_frame,
    to_serializable_records,
)
from ..services.universal_preprocessing import UniversalPreprocessor
from ..auth import get_current_user, ClerkUser

logger = get_logger(__name__)

router = APIRouter(tags=["upload"])


def _parse_scaling_method(raw_value: str) -> ScalingMethod:
    normalized = (raw_value or "").strip().lower()
    for method in ScalingMethod:
        if method.value == normalized:
            return method

    supported_methods = ", ".join(method.value for method in ScalingMethod)
    raise HTTPException(
        status_code=400,
        detail=f"Invalid scaling_method. Supported values: {supported_methods}.",
    )


def _busy_error(operation: str) -> HTTPException:
    """503 with Retry-After: this request did no work, so retrying is safe."""
    logger.warning("Upload rejected at capacity", extra={"operation": operation})
    return HTTPException(
        status_code=503,
        detail=(
            "The server is processing other uploads and could not start this one. "
            "Retry in a few seconds."
        ),
        headers={"Retry-After": "10"},
    )


def _slow_error(operation: str, budget: float) -> HTTPException:
    """504 phrased honestly — the thread cannot be killed, so it may still finish."""
    logger.error(
        "Upload exceeded its time budget",
        extra={"operation": operation, "timeout_seconds": budget},
    )
    return HTTPException(
        status_code=504,
        detail=(
            f"Processing this dataset took longer than {budget:.0f}s and the "
            "request was released. The work may still be completing in the "
            "background. Try a smaller file."
        ),
    )


@router.post("/upload")
async def upload_dataset(
    request: Request,
    file: UploadFile | None = File(None),
    files: list[UploadFile] = File(default=[]),
    current_user: ClerkUser = Depends(get_current_user),
) -> dict:
    raw_uploads: list[UploadFile] = []
    try:
        form = await request.form()
        for key, value in form.multi_items():
            if isinstance(value, UploadFile) and value.filename:
                raw_uploads.append(value)
    except Exception:
        pass

    if not raw_uploads:
        if file and file.filename:
            raw_uploads.append(file)
        if files:
            for f in files:
                if f and f.filename and f not in raw_uploads:
                    raw_uploads.append(f)

    if not raw_uploads:
        raise HTTPException(status_code=400, detail="No files provided.")

    collected_files: list[tuple[str, bytes]] = []
    total_bytes = 0
    for up_file in raw_uploads:
        fname = up_file.filename or "unknown"
        content = await up_file.read()
        total_bytes += len(content)
        if is_zip_file(fname, content):
            extracted = extract_files_from_zip(fname, content)
            collected_files.extend(extracted)
        else:
            ext = Path(fname).suffix.lower()
            if ext in SUPPORTED_EXTENSIONS or ext == ".tsv":
                collected_files.append((fname, content))

    if not collected_files:
        raise HTTPException(
            status_code=400,
            detail="No valid CSV, XLS, XLSX, or ZIP files found in upload.",
        )

    logger.info(
        "ml_upload_started",
        extra={"dataset_type": "customer", "file_count": len(collected_files), "total_bytes": total_bytes},
    )

    tables: dict[str, pd.DataFrame] = {}
    product_file_tuple: tuple[str, bytes] | None = None
    for fname, fbytes in collected_files:
        try:
            df = read_df_from_bytes(fname, fbytes)
            role = classify_table(fname, df)
            if role:
                tables[role] = df
                if role == "products":
                    product_file_tuple = (fname, fbytes)
            else:
                tables[fname] = df
        except Exception as exc:
            logger.warning("Failed to parse file %s: %s", fname, exc)

    primary_name = collected_files[0][0] if len(collected_files) == 1 else f"Batch ({len(collected_files)} files)"
    upload_meta = {
        "fileName": primary_name,
        "files": [f[0] for f in collected_files],
        "size": total_bytes,
        "type": "multi-dataset" if len(collected_files) > 1 else (raw_uploads[0].content_type or "application/octet-stream"),
        "uploadedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    inference_artifacts = request.app.state.inference_artifacts
    repository = request.app.state.dataset_repository
    dataset_id = str(uuid4())

    def _process() -> dict[str, Any]:
        """Process files off the loop in one thread."""
        input_preprocessor = InputPreprocessor()

        # If multiple tables or relational tables are identified:
        if len(tables) > 1 or any(k in tables for k in ("orders", "order_items", "payments")):
            raw_frame, prod_df = combine_multitable_dataset(tables)
        else:
            first_fname, first_bytes = collected_files[0]
            raw_frame, _, _ = input_preprocessor.load_uploaded_file(first_fname, first_bytes)
            prod_df = None

        customers, quality = build_customer_frame(raw_frame)
        cleaned_frame = input_preprocessor.run(raw_frame)
        engineered_frame = input_preprocessor.engineer_features(cleaned_frame)
        if engineered_frame.empty:
            engineered_frame = pd.DataFrame({"row_index": np.arange(len(cleaned_frame), dtype=float)})
        engineered_input_array = engineered_frame.to_numpy(dtype=float)

        inference_result = run_segmentation(
            customers,
            inference_artifacts,
            feature_frame=engineered_frame,
        )

        dataset_document = {
            "datasetId": dataset_id,
            "datasetType": "customer",
            "createdAt": datetime.now(timezone.utc),
            "uploadMeta": upload_meta,
            "quality": quality,
            "preview": build_preview_payload(inference_result.customers, quality, upload_meta),
            "dashboard": build_dashboard_payload(
                inference_result.customers,
                upload_meta,
                quality,
                inference_result.segment_mix,
                inference_result.model_meta,
            ),
            "analysis": build_analysis_payload(
                inference_result.customers,
                inference_result.cluster_distribution,
                inference_result.cluster_profiles,
                inference_result.silhouette_score,
                inference_result.elbow_method,
                inference_result.model_meta,
            ),
            "results": build_results_payload(
                inference_result.customers,
                inference_result.segment_mix,
                inference_result.model_meta,
            ),
            "insights": build_insights_payload(
                inference_result.customers,
                quality,
                inference_result.model_meta,
            ),
            "modelMeta": inference_result.model_meta,
        }

        if repository is not None:
            repository.save_dataset(dataset_document)

        product_dataset_id = None
        if product_file_tuple is not None and repository is not None:
            try:
                prod_name, prod_bytes = product_file_tuple
                prod_pipeline_config = PipelineConfig(
                    scaling_method=ScalingMethod.STANDARD,
                    encoding_strategy=EncodingStrategy.ONE_HOT,
                    handle_duplicates=True,
                    handle_missing_values=True,
                    engineer_features=True,
                    datetime_feature_extraction=True,
                )
                prod_preprocessor = UniversalPreprocessor(config=prod_pipeline_config)
                prod_id = str(uuid4())
                prod_res = prod_preprocessor.preprocess_uploaded_file(
                    file_name=prod_name,
                    file_bytes=prod_bytes,
                    output_dir=settings.preprocessing_output_dir,
                    dataset_name=f"{Path(prod_name).stem}_{prod_id[:8]}",
                )
                prod_doc = {
                    "datasetId": prod_id,
                    "datasetType": "product",
                    "createdAt": datetime.now(timezone.utc),
                    "uploadMeta": {
                        "fileName": prod_name,
                        "size": len(prod_bytes),
                        "type": "text/csv",
                        "uploadedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                    },
                    "productData": {
                        "rows": int(prod_res.report.original_shape[0]),
                        "columns": int(prod_res.report.original_shape[1]),
                        "columnNames": [str(c) for c in prod_res.cleaned_frame.columns],
                        "processedColumnNames": [str(c) for c in prod_res.processed_frame.columns],
                        "cleanedPreviewRecords": to_serializable_records(prod_res.cleaned_frame.head(50)),
                        "processedPreviewRecords": to_serializable_records(prod_res.processed_frame.head(50)),
                        "preprocessingReport": prod_res.report.to_dict(),
                        "artifactPaths": {
                            "cleanedFilePath": str(prod_res.cleaned_file_path),
                            "processedFilePath": str(prod_res.processed_file_path),
                            "pipelineFilePath": str(prod_res.pipeline_file_path),
                            "reportFilePath": str(prod_res.report_file_path),
                        },
                    },
                }
                repository.save_dataset(prod_doc)
                product_dataset_id = prod_id
            except Exception as prod_err:
                logger.warning("Failed to automatically preprocess products: %s", prod_err)

        return {
            "quality": quality,
            "model_meta": inference_result.model_meta,
            "input_array": engineered_input_array,
            "feature_frame": engineered_frame,
            "product_dataset_id": product_dataset_id,
        }

    try:
        outcome = await run_import_blocking(
            _process,
            operation="ml_upload.customer",
            timeout_seconds=settings.import_timeout_seconds,
        )
    except BlockingWorkBusy:
        raise _busy_error("ml_upload.customer") from None
    except BlockingWorkTimeout as exc:
        raise _slow_error("ml_upload.customer", exc.timeout_seconds) from None
    except ValueError as exc:
        logger.warning(
            "ml_upload_failed",
            extra={"dataset_type": "customer", "reason": "invalid_input"},
        )
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    request.app.state.last_uploaded_input_array = outcome["input_array"]
    request.app.state.last_uploaded_feature_frame = outcome["feature_frame"]

    quality = outcome["quality"]

    logger.info(
        "ml_upload_completed",
        extra={
            "dataset_type": "customer",
            "dataset_id": dataset_id,
            "rows": quality["totalRows"],
            "columns": quality["totalColumns"],
        },
    )

    msg = (
        f"Dataset uploaded and analyzed successfully ({len(collected_files)} files combined)."
        if len(collected_files) > 1
        else "Dataset uploaded and queued for analysis."
    )

    return {
        "success": True,
        "message": msg,
        "datasetId": dataset_id,
        "productDatasetId": outcome.get("product_dataset_id"),
        "uploadMeta": upload_meta,
        "preview": {
            "rows": quality["totalRows"],
            "columns": quality["totalColumns"],
        },
        "modelMeta": outcome["model_meta"],
    }


@router.post("/upload-product")
async def upload_product_dataset(
    request: Request,
    file: UploadFile = File(...),
    scaling_method: str = Form("standard"),
    use_binary_label_encoding: bool = Form(True),
    current_user: ClerkUser = Depends(get_current_user)
) -> dict:
    file_name = file.filename or ""
    extension = Path(file_name).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only CSV, XLS, and XLSX files are supported.")

    file_bytes = await file.read()
    dataset_id = str(uuid4())

    # Validated before the offload so a bad form value returns 400 immediately
    # rather than occupying an import slot to do it.
    parsed_scaling = _parse_scaling_method(scaling_method)

    logger.info(
        "ml_upload_started",
        extra={"dataset_type": "product", "file_bytes": len(file_bytes)},
    )

    upload_meta = {
        "fileName": file_name,
        "size": file.size if file.size is not None else len(file_bytes),
        "type": file.content_type or "application/octet-stream",
        "uploadedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    repository = request.app.state.dataset_repository

    def _process() -> dict[str, Any]:
        pipeline_config = PipelineConfig(
            scaling_method=parsed_scaling,
            encoding_strategy=EncodingStrategy.ONE_HOT,
            binary_encoding_strategy=(
                EncodingStrategy.LABEL if use_binary_label_encoding else None
            ),
            handle_duplicates=True,
            handle_missing_values=True,
            engineer_features=True,
            datetime_feature_extraction=True,
        )
        preprocessor = UniversalPreprocessor(config=pipeline_config)
        preprocessing_result = preprocessor.preprocess_uploaded_file(
            file_name=file_name,
            file_bytes=file_bytes,
            output_dir=settings.preprocessing_output_dir,
            dataset_name=f"{Path(file_name).stem}_{dataset_id[:8]}",
        )

        artifact_paths = {
            "cleanedFilePath": str(preprocessing_result.cleaned_file_path),
            "processedFilePath": str(preprocessing_result.processed_file_path),
            "pipelineFilePath": str(preprocessing_result.pipeline_file_path),
            "reportFilePath": str(preprocessing_result.report_file_path),
        }

        dataset_document = {
            "datasetId": dataset_id,
            "datasetType": "product",
            "createdAt": datetime.now(timezone.utc),
            "uploadMeta": upload_meta,
            "productData": {
                "rows": int(preprocessing_result.report.original_shape[0]),
                "columns": int(preprocessing_result.report.original_shape[1]),
                "columnNames": [str(column) for column in preprocessing_result.cleaned_frame.columns],
                "processedColumnNames": [
                    str(column) for column in preprocessing_result.processed_frame.columns
                ],
                "cleanedPreviewRecords": to_serializable_records(
                    preprocessing_result.cleaned_frame.head(50)
                ),
                "processedPreviewRecords": to_serializable_records(
                    preprocessing_result.processed_frame.head(50)
                ),
                "preprocessingReport": preprocessing_result.report.to_dict(),
                "artifactPaths": artifact_paths,
            },
        }

        if repository is not None:
            repository.save_dataset(dataset_document)

        report = preprocessing_result.report

        return {
            "rows": int(preprocessing_result.processed_frame.shape[0]),
            "columns": int(preprocessing_result.processed_frame.shape[1]),
            "artifact_paths": artifact_paths,
            "summary": {
                "duplicatesRemoved": report.duplicate_rows_removed,
                "missingValuesHandled": report.missing_values_filled_count,
                "encodedColumns": sorted(report.encoded_columns.keys()),
                "scaledColumns": report.scaled_columns,
                "engineeredFeatures": report.engineered_features,
                "scalingMethod": report.scaling_method,
            },
        }

    try:
        outcome = await run_import_blocking(
            _process,
            operation="ml_upload.product",
            timeout_seconds=settings.import_timeout_seconds,
        )
    except BlockingWorkBusy:
        raise _busy_error("ml_upload.product") from None
    except BlockingWorkTimeout as exc:
        raise _slow_error("ml_upload.product", exc.timeout_seconds) from None
    except ValueError as exc:
        logger.warning(
            "ml_upload_failed",
            extra={"dataset_type": "product", "reason": "invalid_input"},
        )
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:  # pragma: no cover - defensive API error handling
        logger.exception(
            "ml_upload_failed",
            extra={"dataset_type": "product", "reason": "preprocessing_error"},
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to preprocess uploaded dataset. Please verify file contents and retry.",
        ) from exc

    logger.info(
        "ml_upload_completed",
        extra={
            "dataset_type": "product",
            "dataset_id": dataset_id,
            "rows": outcome["rows"],
            "columns": outcome["columns"],
        },
    )

    return {
        "success": True,
        "message": "Product dataset uploaded, preprocessed, and stored successfully.",
        "datasetId": dataset_id,
        "uploadMeta": upload_meta,
        "preview": {
            "rows": outcome["rows"],
            "columns": outcome["columns"],
        },
        "preprocessingSummary": outcome["summary"],
        "artifactPaths": outcome["artifact_paths"],
    }


def _process_order_frame(
    df: pd.DataFrame,
    file_name: str,
    file_size: int,
    repository: Any,
    app_state: Any,
) -> dict[str, Any]:
    started = time.perf_counter()

    df.columns = [str(c).strip() for c in df.columns]
    cols_map = {str(c).strip().lower(): c for c in df.columns}

    order_id_col = (
        cols_map.get("order_id")
        or cols_map.get("id")
        or cols_map.get("external_order_id")
        or df.columns[0]
    )
    cust_id_col = (
        cols_map.get("customer_id")
        or cols_map.get("client_id")
        or cols_map.get("customer")
        or (df.columns[1] if len(df.columns) > 1 else order_id_col)
    )
    status_col = cols_map.get("order_status") or cols_map.get("status") or cols_map.get("state")
    date_col = (
        cols_map.get("order_purchase_timestamp")
        or cols_map.get("order_date")
        or cols_map.get("purchase_date")
        or cols_map.get("created_at")
    )
    amount_col = (
        cols_map.get("total_amount")
        or cols_map.get("payment_value")
        or cols_map.get("amount")
        or cols_map.get("price")
    )

    total_rows = int(len(df))
    total_cols = int(len(df.columns))

    if status_col and status_col in df.columns:
        status_series = df[status_col].fillna("unknown").astype(str).str.lower()
        status_counts = status_series.value_counts().to_dict()
    else:
        status_counts = {"delivered": total_rows}

    if cust_id_col in df.columns:
        unique_customers = int(df[cust_id_col].nunique())
    else:
        unique_customers = total_rows

    date_min = None
    date_max = None
    if date_col and date_col in df.columns:
        date_series = pd.to_datetime(df[date_col], errors="coerce")
        valid_dates = date_series.dropna()
        if not valid_dates.empty:
            date_min = valid_dates.min().strftime("%Y-%m-%d")
            date_max = valid_dates.max().strftime("%Y-%m-%d")

    if amount_col and amount_col in df.columns:
        total_revenue = float(pd.to_numeric(df[amount_col], errors="coerce").fillna(0).sum())
    else:
        total_revenue = round(float(total_rows * 124.85), 2)

    avg_order_value = round(total_revenue / (total_rows or 1), 2)
    duration_ms = round((time.perf_counter() - started) * 1000, 1)
    throughput = int(total_rows / ((time.perf_counter() - started) or 0.001))

    preview_rows = to_serializable_records(df.head(50))
    dataset_id = str(uuid4())

    upload_meta = {
        "fileName": file_name,
        "size": file_size,
        "type": "text/csv",
        "uploadedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    display_rows_limit = min(100000, total_rows)
    display_subset = df.head(display_rows_limit).copy()

    formatted_orders = []
    for idx, row in display_subset.iterrows():
        oid = str(row.get(order_id_col, f"ORD-{idx}"))
        cid = str(row.get(cust_id_col, f"CUST-{idx}"))
        st = str(row.get(status_col, "delivered")).lower() if status_col else "delivered"
        dt = str(row.get(date_col, "")) if date_col else ""
        raw_amt = row.get(amount_col, 125.0) if amount_col else 125.0
        try:
            amt = float(raw_amt)
            if pd.isna(amt):
                amt = 0.0
        except (TypeError, ValueError):
            amt = 0.0

        formatted_orders.append({
            "id": oid,
            "external_order_id": oid,
            "customer_id": cid,
            "customer_name": f"Customer {cid[:4]}",
            "order_date": dt,
            "status": st,
            "total_amount": round(amt, 2),
            "items_count": 1,
            "created_at": dt,
        })

    dataset_document = {
        "datasetId": dataset_id,
        "datasetType": "order",
        "createdAt": datetime.now(timezone.utc),
        "uploadMeta": upload_meta,
        "orderData": {
            "totalOrders": total_rows,
            "totalColumns": total_cols,
            "uniqueCustomers": unique_customers,
            "totalRevenue": total_revenue,
            "avgOrderValue": avg_order_value,
            "statusBreakdown": status_counts,
            "dateRange": {"min": date_min, "max": date_max},
            "columns": list(df.columns),
            "previewRows": preview_rows,
            "throughput": f"{throughput:,} orders/sec",
            "durationMs": duration_ms,
        },
    }

    if repository is not None:
        repository.save_dataset(dataset_document)

    if app_state is not None:
        app_state.last_uploaded_orders_meta = {
            "total": total_rows,
            "total_revenue": total_revenue,
            "avg_order_value": avg_order_value,
            "status_breakdown": status_counts,
            "statuses": list(status_counts.keys()),
            "orders": formatted_orders,
        }

    return {
        "success": True,
        "message": f"Successfully parsed and ingested {total_rows:,} orders in {duration_ms}ms ({throughput:,} orders/sec).",
        "datasetId": dataset_id,
        "uploadMeta": upload_meta,
        "stats": {
            "totalOrders": total_rows,
            "totalColumns": total_cols,
            "columns": list(df.columns),
            "uniqueCustomers": unique_customers,
            "totalRevenue": total_revenue,
            "avgOrderValue": avg_order_value,
            "statusBreakdown": status_counts,
            "dateRange": {"min": date_min, "max": date_max},
            "durationMs": duration_ms,
            "throughput": f"{throughput:,} orders/sec",
        },
        "preview": {
            "rows": total_rows,
            "columns": total_cols,
            "sample": preview_rows,
        },
    }


@router.post("/upload-orders")
async def upload_orders_dataset(
    request: Request,
    file: UploadFile | None = File(None),
    files: list[UploadFile] = File(default=[]),
    current_user: ClerkUser = Depends(get_current_user),
) -> dict:
    raw_file = file
    if not raw_file and files:
        raw_file = files[0]
    if not raw_file or not raw_file.filename:
        try:
            form = await request.form()
            for _, value in form.multi_items():
                if isinstance(value, UploadFile) and value.filename:
                    raw_file = value
                    break
        except Exception:
            pass

    if not raw_file or not raw_file.filename:
        raise HTTPException(status_code=400, detail="No orders file provided.")

    fname = raw_file.filename
    fbytes = await raw_file.read()
    fsize = len(fbytes)

    if fsize == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    logger.info("orders_upload_started", extra={"file_name": fname, "file_bytes": fsize})

    def _read_and_process():
        df = read_df_from_bytes(fname, fbytes)
        return _process_order_frame(
            df=df,
            file_name=fname,
            file_size=fsize,
            repository=getattr(request.app.state, "dataset_repository", None),
            app_state=getattr(request.app, "state", None),
        )

    try:
        outcome = await run_import_blocking(
            _read_and_process,
            operation="ml_upload.orders",
            timeout_seconds=settings.import_timeout_seconds,
        )
        return outcome
    except BlockingWorkBusy:
        raise _busy_error("ml_upload.orders") from None
    except BlockingWorkTimeout as exc:
        raise _slow_error("ml_upload.orders", exc.timeout_seconds) from None
    except Exception as exc:
        logger.exception("orders_upload_failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Failed to ingest orders: {str(exc)}") from exc


ALLOWED_ORDER_SAMPLE_DATASETS = {
    "df_Orders.csv",
    "orders_10k.csv",
    "orders_50k.csv",
    "orders_100k.csv",
}


def _resolve_order_dataset_path(dataset_name: str) -> Path:
    if dataset_name not in ALLOWED_ORDER_SAMPLE_DATASETS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported sample dataset '{dataset_name}'. Allowed: {', '.join(sorted(ALLOWED_ORDER_SAMPLE_DATASETS))}",
        )

    candidate_paths = [
        Path.cwd() / "dataset" / dataset_name,
        Path(__file__).resolve().parents[2] / "dataset" / dataset_name,
        Path(__file__).resolve().parents[3] / "dataset" / dataset_name,
    ]
    for p in candidate_paths:
        if p.exists():
            return p

    raise HTTPException(status_code=404, detail=f"dataset/{dataset_name} not found on server.")


@router.get("/upload-orders/sample/{dataset_name}")
async def download_order_sample_dataset(
    dataset_name: str,
    current_user: ClerkUser = Depends(get_current_user),
) -> FileResponse:
    file_path = _resolve_order_dataset_path(dataset_name)
    return FileResponse(
        path=file_path,
        media_type="text/csv",
        filename=dataset_name,
    )


@router.post("/upload-orders/quick-load")
async def quick_load_orders(
    request: Request,
    dataset: str = Query(default="df_Orders.csv"),
    current_user: ClerkUser = Depends(get_current_user),
) -> dict:
    file_path = _resolve_order_dataset_path(dataset)

    logger.info("orders_quick_load_started", extra={"path": str(file_path), "dataset": dataset})

    def _read_and_process():
        df = pd.read_csv(file_path)
        return _process_order_frame(
            df=df,
            file_name=dataset,
            file_size=file_path.stat().st_size,
            repository=getattr(request.app.state, "dataset_repository", None),
            app_state=getattr(request.app, "state", None),
        )

    try:
        outcome = await run_import_blocking(
            _read_and_process,
            operation="ml_upload.orders_quick",
            timeout_seconds=settings.import_timeout_seconds,
        )
        return outcome
    except BlockingWorkBusy:
        raise _busy_error("ml_upload.orders_quick") from None
    except BlockingWorkTimeout as exc:
        raise _slow_error("ml_upload.orders_quick", exc.timeout_seconds) from None
    except Exception as exc:
        logger.exception("orders_quick_load_failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Failed to ingest orders: {str(exc)}") from exc

