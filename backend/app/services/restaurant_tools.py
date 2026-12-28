from typing import Any, Dict, List, Optional
from urllib.parse import quote_plus
from ..database import store


def build_maps_url(restaurant: Dict[str, Any]) -> Optional[str]:
    """Generate a reliable Google Maps link only when real coordinates or address exist."""
    lat = restaurant.get("latitude")
    lng = restaurant.get("longitude")
    address = (restaurant.get("address") or "").strip()
    if lat is not None and lng is not None:
        return f"https://www.google.com/maps/search/?api=1&query={lat},{lng}"
    if address:
        return f"https://www.google.com/maps/search/?api=1&query={quote_plus(address)}"
    return None


def enrich_restaurant(restaurant: Dict[str, Any], include_items: bool = False) -> Dict[str, Any]:
    r = dict(restaurant)
    items = store.list("menu_items", lambda i: i.get("restaurant_id") == r["id"])
    available_items = [i for i in items if i.get("availability") == "available"]
    prices = [i["price"] for i in available_items if isinstance(i.get("price"), (int, float))]

    r["maps_url"] = build_maps_url(r)
    r["app_link"] = f"/restaurants/{r['id']}"
    r["total_items"] = len(items)
    r["available_items_count"] = len(available_items)
    r["sold_out_items_count"] = len(items) - len(available_items)
    r["min_price"] = min(prices) if prices else None
    r["max_price"] = max(prices) if prices else None
    if include_items:
        r["menu_items"] = items
    return r


def search_restaurants(
    query: str = "",
    airport: Optional[str] = None,
    terminal: Optional[str] = None,
    cuisine: Optional[str] = None,
    veg_only: bool = False,
    available_only: bool = True,
) -> List[Dict[str, Any]]:
    q = (query or "").strip().lower()
    ap = (airport or "").strip().lower()
    term = (terminal or "").strip().lower()
    cuis = (cuisine or "").strip().lower()

    results = []
    for raw in store.list("restaurants"):
        if ap and ap not in (raw.get("airport") or "").lower():
            continue
        if term and term not in (raw.get("terminal") or "").lower():
            continue
        if cuis and cuis not in (raw.get("cuisine_type") or "").lower():
            continue
        if available_only and raw.get("status") != "open":
            continue

        r = enrich_restaurant(raw, include_items=False)
        items = store.list("menu_items", lambda i: i.get("restaurant_id") == raw["id"])
        if veg_only and not any(i.get("is_veg") and i.get("availability") == "available" for i in items):
            continue

        if q:
            haystack = " ".join([
                raw.get("name", ""),
                raw.get("cuisine_type", ""),
                raw.get("description", ""),
                raw.get("airport", ""),
                raw.get("terminal", ""),
                " ".join(i.get("name", "") for i in items),
            ]).lower()
            if q not in haystack:
                continue

        results.append(r)
    return results


def search_food_items(
    query: str = "",
    max_price: Optional[float] = None,
    veg_only: bool = False,
    dietary: Optional[str] = None,
    spicy_only: bool = False,
    airport: Optional[str] = None,
    terminal: Optional[str] = None,
    max_prep_minutes: Optional[int] = None,
    available_only: bool = True,
) -> List[Dict[str, Any]]:
    q = (query or "").strip().lower()
    diet = (dietary or "").strip().lower()
    ap = (airport or "").strip().lower()
    term = (terminal or "").strip().lower()

    restaurants_by_id = {r["id"]: r for r in store.list("restaurants")}
    results = []
    for item in store.list("menu_items"):
        rest = restaurants_by_id.get(item.get("restaurant_id"))
        if not rest:
            continue
        if available_only and (item.get("availability") != "available" or rest.get("status") != "open"):
            continue
        if max_price is not None and item.get("price", 0) > max_price:
            continue
        if veg_only and not item.get("is_veg"):
            continue
        if diet and diet not in [d.lower() for d in item.get("dietary_labels", [])]:
            continue
        if spicy_only and item.get("spicy_level") != "spicy":
            continue
        if max_prep_minutes is not None and item.get("prep_time_minutes", 10) > max_prep_minutes:
            continue
        if ap and ap not in (rest.get("airport") or "").lower():
            continue
        if term and term not in (rest.get("terminal") or "").lower():
            continue
        if q:
            haystack = " ".join([
                item.get("name", ""),
                item.get("description", ""),
                item.get("category", ""),
                rest.get("name", ""),
                rest.get("cuisine_type", ""),
            ]).lower()
            if q not in haystack:
                continue

        results.append({
            **item,
            "restaurant_name": rest["name"],
            "airport": rest["airport"],
            "terminal": rest["terminal"],
            "shop_location": rest["shop_location"],
            "data_source": rest.get("data_source", "demo_data"),
            "app_link": f"/restaurants/{rest['id']}",
            "maps_url": build_maps_url(rest),
        })
    results.sort(key=lambda x: x["price"])
    return results


def filter_by_budget(max_budget: float, airport: Optional[str] = None, terminal: Optional[str] = None, veg_only: bool = False) -> List[Dict[str, Any]]:
    return search_food_items(max_price=max_budget, airport=airport, terminal=terminal, veg_only=veg_only, available_only=True)


def compare_restaurants(restaurant_names: List[str]) -> Dict[str, Any]:
    targets = [n.strip().lower() for n in restaurant_names if n.strip()]
    matched = []
    for raw in store.list("restaurants"):
        name_l = raw["name"].lower()
        if any(t in name_l or name_l in t for t in targets):
            r = enrich_restaurant(raw, include_items=False)
            avail = store.list("menu_items", lambda i: i.get("restaurant_id") == raw["id"] and i.get("availability") == "available")
            avail.sort(key=lambda x: x["price"])
            matched.append({
                "id": r["id"],
                "name": r["name"],
                "airport": r["airport"],
                "terminal": r["terminal"],
                "cuisine_type": r["cuisine_type"],
                "status": r["status"],
                "rating": r.get("rating"),
                "min_price": r["min_price"],
                "max_price": r["max_price"],
                "available_items_count": r["available_items_count"],
                "cheapest_items": [{"name": i["name"], "price": i["price"], "is_veg": i["is_veg"]} for i in avail[:3]],
                "data_source": r.get("data_source"),
                "app_link": r["app_link"],
                "maps_url": r["maps_url"],
            })
    return {"compared": matched, "count": len(matched)}


def check_availability(query: str) -> List[Dict[str, Any]]:
    q = (query or "").strip().lower()
    restaurants_by_id = {r["id"]: r for r in store.list("restaurants")}
    out = []
    for item in store.list("menu_items"):
        rest = restaurants_by_id.get(item.get("restaurant_id"))
        if not rest:
            continue
        if q in item["name"].lower() or q in rest["name"].lower():
            out.append({
                "item_name": item["name"],
                "price": item["price"],
                "availability": item["availability"],
                "restaurant_name": rest["name"],
                "restaurant_status": rest["status"],
                "terminal": rest["terminal"],
                "updated_at": item.get("updated_at"),
                "app_link": f"/restaurants/{rest['id']}",
            })
    return out


def get_restaurant_details(restaurant_id_or_name: str) -> Optional[Dict[str, Any]]:
    key = (restaurant_id_or_name or "").strip().lower()
    raw = store.find_one("restaurants", lambda r: r["id"].lower() == key or key in r["name"].lower())
    if not raw:
        return None
    return enrich_restaurant(raw, include_items=True)


def get_user_preferences(user: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "name": user.get("name"),
        "preferred_language": user.get("preferred_language", "en"),
        "airport": user.get("airport"),
        "terminal": user.get("terminal"),
        "gate": user.get("gate"),
        "boarding_time": user.get("boarding_time"),
        "budget": user.get("budget"),
        "veg_preference": user.get("veg_preference", "all"),
        "dietary_requirements": user.get("dietary_requirements", []),
        "preferred_cuisines": user.get("preferred_cuisines", []),
    }


def suggest_meal_combinations(
    max_budget: float,
    people: int = 1,
    veg_only: bool = False,
    airport: Optional[str] = None,
    terminal: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Compute real combinations strictly using backend arithmetic and available menu items."""
    items = search_food_items(max_price=max_budget, veg_only=veg_only, airport=airport, terminal=terminal, available_only=True)
    by_rest: Dict[str, List[Dict[str, Any]]] = {}
    for i in items:
        by_rest.setdefault(i["restaurant_id"], []).append(i)

    combos = []
    for rest_id, r_items in by_rest.items():
        if len(r_items) < 2:
            if people == 1 and r_items:
                one = r_items[0]
                combos.append({
                    "restaurant_id": rest_id,
                    "restaurant_name": one["restaurant_name"],
                    "terminal": one["terminal"],
                    "items": [{"name": one["name"], "price": one["price"]}],
                    "total_price": one["price"],
                    "remaining_budget": round(max_budget - one["price"], 2),
                    "app_link": one["app_link"],
                    "maps_url": one["maps_url"],
                })
            continue
        # Pair items within budget
        for i in range(len(r_items)):
            for j in range(i + 1, len(r_items)):
                total = r_items[i]["price"] + r_items[j]["price"]
                if total <= max_budget:
                    combos.append({
                        "restaurant_id": rest_id,
                        "restaurant_name": r_items[i]["restaurant_name"],
                        "terminal": r_items[i]["terminal"],
                        "items": [
                            {"name": r_items[i]["name"], "price": r_items[i]["price"]},
                            {"name": r_items[j]["name"], "price": r_items[j]["price"]},
                        ],
                        "total_price": round(total, 2),
                        "remaining_budget": round(max_budget - total, 2),
                        "app_link": r_items[i]["app_link"],
                        "maps_url": r_items[i]["maps_url"],
                    })
    combos.sort(key=lambda c: (-len(c["items"]), c["total_price"]))
    return combos[:5]


def get_navigation_information(restaurant_name: str) -> Optional[Dict[str, Any]]:
    rest = get_restaurant_details(restaurant_name)
    if not rest:
        return None
    return {
        "restaurant_name": rest["name"],
        "airport": rest["airport"],
        "terminal": rest["terminal"],
        "shop_location": rest["shop_location"],
        "address": rest.get("address"),
        "maps_url": rest.get("maps_url"),
        "app_link": rest.get("app_link"),
        "note": "Exact indoor walking routes are not invented; use the terminal and gate shop location listed above.",
    }


def get_menu_source_information() -> List[Dict[str, Any]]:
    return [
        {
            "restaurant_id": r["id"],
            "name": r["name"],
            "data_source": r.get("data_source", "demo_data"),
            "source_label": r.get("source_label", "Demo Data"),
            "last_synced_at": r.get("last_synced_at"),
        }
        for r in store.list("restaurants")
    ]


def get_latest_menu_updates(limit: int = 5) -> List[Dict[str, Any]]:
    updates = store.list("menu_updates")
    updates.sort(key=lambda x: x.get("updated_at", ""), reverse=True)
    return updates[:limit]


def get_price_history(restaurant_id: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
    history = store.list("price_history", lambda h: (not restaurant_id) or h.get("restaurant_id") == restaurant_id)
    history.sort(key=lambda x: x.get("changed_at", ""), reverse=True)
    return history[:limit]
