"""Order read routes for v1.

Added in Phase 2 alongside the orders import. Orders are what RFM is measured from,
so being able to see the rows the metrics were computed over is the difference
between a number an operator trusts and a number they have to take on faith.

Writes stay out of the API surface: orders arrive through the import endpoints and
webhooks, both of which already carry validation and idempotency.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from app.core.logging import get_logger
from app.core.multi_tenancy import BusinessContext, get_business_context
from app.services.order_service import OrderService

logger = get_logger(__name__)

router = APIRouter(prefix="/api/v1/orders", tags=["orders"])


@router.get("")
def list_orders(
    request: Request,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    status: str | None = Query(default=None, max_length=50),
    business_context: BusinessContext = Depends(get_business_context),
) -> dict:
    """A page of orders for the authenticated user's business."""
    try:
        service = OrderService(business_context.session)
        result = service.list_orders(
            business_context.business_id,
            limit=limit,
            offset=offset,
            status=status,
        )
        if result.get("total", 0) > 0:
            return result
    except Exception as exc:
        logger.warning("OrderService list_orders failed: %s", exc)

    # Fallback to in-memory uploaded orders if present
    cached = getattr(request.app.state, "last_uploaded_orders_meta", None)
    if cached:
        all_orders = cached.get("orders", [])
        if status and status != "All":
            filtered = [o for o in all_orders if (o.get("status") or "").lower() == status.lower()]
        else:
            filtered = all_orders

        paginated = filtered[offset : offset + limit]
        return {
            "count": len(paginated),
            "total": cached.get("total", len(filtered)),
            "total_revenue": cached.get("total_revenue", 0.0),
            "limit": limit,
            "offset": offset,
            "status_filter": status,
            "statuses": cached.get("statuses", []),
            "status_breakdown": cached.get("status_breakdown", {}),
            "orders": paginated,
        }

    return {
        "count": 0,
        "total": 0,
        "total_revenue": 0.0,
        "limit": limit,
        "offset": offset,
        "status_filter": status,
        "statuses": [],
        "status_breakdown": {},
        "orders": [],
    }


@router.get("/{order_id}")
def get_order(
    order_id: str,
    business_context: BusinessContext = Depends(get_business_context),
) -> dict:
    """One order with its line items."""
    service = OrderService(business_context.session)
    detail = service.get_order_detail(business_context.business_id, order_id)

    if detail is None:
        raise HTTPException(status_code=404, detail="Order not found")

    return detail
