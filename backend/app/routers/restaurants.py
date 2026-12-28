import asyncio
import json
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from ..adapters.brands import get_all_brand_statuses
from ..database import store
from ..models import NaturalSearchRequest
from ..services import restaurant_tools as tools
from ..services.gemini_service import _detect_intent_filters

router = APIRouter(prefix="/api/restaurants", tags=["Restaurants"])


@router.get("")
def list_restaurants(
    query: str = Query(default=""),
    airport: Optional[str] = Query(default=None),
    terminal: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    veg_only: bool = Query(default=False),
    available_only: bool = Query(default=False),
    max_price: Optional[float] = Query(default=None),
):
    results = tools.search_restaurants(
        query=query,
        airport=airport,
        terminal=terminal,
        cuisine=cuisine,
        veg_only=veg_only,
        available_only=available_only,
    )
    if max_price is not None:
        filtered = []
        for r in results:
            if r.get("min_price") is not None and r["min_price"] <= max_price:
                filtered.append(r)
        results = filtered
    return {
        "restaurants": results,
        "count": len(results),
    }


@router.get("/items/search")
def search_items(
    query: str = Query(default=""),
    max_price: Optional[float] = Query(default=None),
    veg_only: bool = Query(default=False),
    dietary: Optional[str] = Query(default=None),
    spicy_only: bool = Query(default=False),
    airport: Optional[str] = Query(default=None),
    terminal: Optional[str] = Query(default=None),
    max_prep_minutes: Optional[int] = Query(default=None),
    available_only: bool = Query(default=True),
):
    items = tools.search_food_items(
        query=query,
        max_price=max_price,
        veg_only=veg_only,
        dietary=dietary,
        spicy_only=spicy_only,
        airport=airport,
        terminal=terminal,
        max_prep_minutes=max_prep_minutes,
        available_only=available_only,
    )
    return {"items": items, "count": len(items)}


@router.post("/natural-search")
def natural_search(req: NaturalSearchRequest):
    filters = _detect_intent_filters(req.query, {"airport": req.airport})
    items = tools.search_food_items(
        max_price=filters["budget"],
        veg_only=filters["veg_only"],
        dietary=filters["dietary"],
        spicy_only=filters["spicy_only"],
        airport=req.airport,
        terminal=filters["terminal"],
        max_prep_minutes=filters["max_prep_minutes"],
        available_only=True,
    )
    return {
        "extracted_filters": {
            "budget": filters["budget"],
            "terminal": filters["terminal"],
            "veg_only": filters["veg_only"],
            "dietary": filters["dietary"],
            "spicy_only": filters["spicy_only"],
            "max_prep_minutes": filters["max_prep_minutes"],
        },
        "items": items,
        "count": len(items),
    }


@router.get("/compare")
def compare(names: str = Query(..., description="Comma-separated restaurant names")):
    name_list = [n.strip() for n in names.split(",") if n.strip()]
    return tools.compare_restaurants(name_list)


@router.get("/brands/status")
def brands_status():
    return {"brands": get_all_brand_statuses()}


@router.get("/updates/latest")
def latest_updates(limit: int = Query(default=10, le=50)):
    return {"updates": tools.get_latest_menu_updates(limit)}


@router.get("/events/stream")
async def stream_events():
    """Server-Sent Events endpoint providing real-time menu, price & availability updates without refresh."""
    q = store.subscribe()

    async def event_generator():
        try:
            yield f"data: {json.dumps({'type': 'connected'})}\n\n"
            while True:
                try:
                    event = await asyncio.wait_for(q.get(), timeout=20.0)
                    yield f"data: {json.dumps(event)}\n\n"
                except asyncio.TimeoutError:
                    yield ": keep-alive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            store.unsubscribe(q)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@router.get("/{restaurant_id}")
def get_restaurant(restaurant_id: str):
    raw = store.get_by_id("restaurants", restaurant_id)
    if not raw:
        raise HTTPException(status_code=404, detail="Restaurant not found.")
    enriched = tools.enrich_restaurant(raw, include_items=True)
    enriched["price_history"] = tools.get_price_history(restaurant_id, limit=10)
    return {"restaurant": enriched}
