from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from ..auth import require_owner
from ..database import gen_id, store, utc_now
from ..models import (
    BulkAvailabilityRequest,
    CategoryCreateRequest,
    MenuItemCreateRequest,
    MenuItemUpdateRequest,
    RestaurantUpdateRequest,
)
from ..services import restaurant_tools as tools
from ..services.gemini_service import scan_menu_image

router = APIRouter(prefix="/api/owner", tags=["Restaurant Owner"])


def _get_owned_restaurant(owner: dict) -> dict:
    rest_id = owner.get("restaurant_id")
    rest = store.get_by_id("restaurants", rest_id) if rest_id else None
    if not rest or rest.get("owner_id") != owner["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorised to manage this restaurant.",
        )
    return rest


def _log_update(restaurant: dict, summary: str) -> None:
    ts = utc_now()
    store.update("restaurants", restaurant["id"], {"updated_at": ts, "last_synced_at": ts, "data_source": "owner_update", "source_label": "Owner-Managed Live Menu"})
    store.insert("menu_updates", {
        "id": gen_id("upd"),
        "restaurant_id": restaurant["id"],
        "restaurant_name": restaurant["name"],
        "summary": summary,
        "updated_at": ts,
    })
    store.broadcast("menu_updated", {
        "restaurant_id": restaurant["id"],
        "restaurant_name": restaurant["name"],
        "summary": summary,
    })


@router.get("/dashboard")
def get_owner_dashboard(owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    enriched = tools.enrich_restaurant(rest, include_items=True)
    history = tools.get_price_history(rest["id"], limit=15)
    updates = store.list("menu_updates", lambda u: u.get("restaurant_id") == rest["id"])
    updates.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
    return {
        "restaurant": enriched,
        "stats": {
            "total_items": enriched["total_items"],
            "available_items": enriched["available_items_count"],
            "sold_out_items": enriched["sold_out_items_count"],
            "status": enriched["status"],
        },
        "price_history": history,
        "recent_updates": updates[:10],
    }


@router.put("/restaurant")
def update_restaurant(req: RestaurantUpdateRequest, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    patch = {k: v for k, v in req.model_dump().items() if v is not None}
    patch["updated_at"] = utc_now()
    patch["last_synced_at"] = utc_now()
    updated = store.update("restaurants", rest["id"], patch)
    summary = f"Updated restaurant details ({', '.join(patch.keys())})."
    if "status" in patch:
        summary = f"Restaurant status changed to {patch['status'].upper()}."
    _log_update(rest, summary)
    return {"restaurant": tools.enrich_restaurant(updated, include_items=True)}


@router.post("/categories")
def add_category(req: CategoryCreateRequest, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    cats = list(rest.get("menu_categories", []))
    cat_name = req.name.strip()
    if cat_name not in cats:
        cats.append(cat_name)
        store.update("restaurants", rest["id"], {"menu_categories": cats, "updated_at": utc_now()})
        _log_update(rest, f"Added menu category '{cat_name}'.")
    return {"menu_categories": cats}


@router.post("/items", status_code=status.HTTP_201_CREATED)
def add_item(req: MenuItemCreateRequest, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    ts = utc_now()
    item = {
        "id": gen_id("itm"),
        "restaurant_id": rest["id"],
        "name": req.name.strip(),
        "category": req.category.strip(),
        "description": (req.description or "").strip(),
        "price": round(float(req.price), 2),
        "image_url": (req.image_url or "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80").strip(),
        "is_veg": req.is_veg,
        "dietary_labels": req.dietary_labels,
        "availability": req.availability,
        "spicy_level": req.spicy_level or "mild",
        "prep_time_minutes": req.prep_time_minutes or 10,
        "updated_at": ts,
    }
    store.insert("menu_items", item)
    cats = list(rest.get("menu_categories", []))
    if item["category"] not in cats:
        cats.append(item["category"])
        store.update("restaurants", rest["id"], {"menu_categories": cats})
    _log_update(rest, f"Added '{item['name']}' at ₹{item['price']}.")
    return {"item": item}


@router.put("/items/{item_id}")
def edit_item(item_id: str, req: MenuItemUpdateRequest, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    existing = store.get_by_id("menu_items", item_id)
    if not existing or existing.get("restaurant_id") != rest["id"]:
        raise HTTPException(status_code=404, detail="Menu item not found in your restaurant.")

    patch = {k: v for k, v in req.model_dump().items() if v is not None}
    ts = utc_now()
    patch["updated_at"] = ts

    changes = []
    if "price" in patch and float(patch["price"]) != float(existing.get("price", 0)):
        old_p = float(existing["price"])
        new_p = round(float(patch["price"]), 2)
        patch["price"] = new_p
        store.insert("price_history", {
            "id": gen_id("ph"),
            "restaurant_id": rest["id"],
            "item_id": item_id,
            "item_name": patch.get("name", existing["name"]),
            "old_price": old_p,
            "new_price": new_p,
            "changed_by": owner["id"],
            "changed_at": ts,
        })
        changes.append(f"price ₹{old_p} → ₹{new_p}")
    if "availability" in patch and patch["availability"] != existing.get("availability"):
        label = "AVAILABLE" if patch["availability"] == "available" else "SOLD OUT"
        changes.append(f"marked {label}")

    updated = store.update("menu_items", item_id, patch)
    summary = f"Updated '{updated['name']}'" + (f" ({', '.join(changes)})" if changes else "") + "."
    _log_update(rest, summary)
    return {"item": updated}


@router.delete("/items/{item_id}")
def delete_item(item_id: str, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    existing = store.get_by_id("menu_items", item_id)
    if not existing or existing.get("restaurant_id") != rest["id"]:
        raise HTTPException(status_code=404, detail="Menu item not found in your restaurant.")
    store.delete("menu_items", item_id)
    _log_update(rest, f"Deleted '{existing['name']}'.")
    return {"deleted": True, "item_id": item_id}


@router.post("/items/bulk-availability")
def bulk_availability(req: BulkAvailabilityRequest, owner: dict = Depends(require_owner)):
    rest = _get_owned_restaurant(owner)
    ts = utc_now()
    updated_count = 0
    for item_id in req.item_ids:
        existing = store.get_by_id("menu_items", item_id)
        if existing and existing.get("restaurant_id") == rest["id"]:
            store.update("menu_items", item_id, {"availability": req.availability, "updated_at": ts})
            updated_count += 1
    label = "AVAILABLE" if req.availability == "available" else "SOLD OUT"
    _log_update(rest, f"Bulk updated {updated_count} item(s) to {label}.")
    return {"updated_count": updated_count, "availability": req.availability}


@router.post("/scan-menu")
async def scan_menu(file: UploadFile = File(...), owner: dict = Depends(require_owner)):
    _get_owned_restaurant(owner)
    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    result = scan_menu_image(image_bytes, mime_type=file.content_type or "image/jpeg")
    return result
