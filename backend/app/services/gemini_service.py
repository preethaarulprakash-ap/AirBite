import json
import re
from typing import Any, Dict, List, Optional

from ..config import GEMINI_API_KEY, GEMINI_MODEL, is_gemini_configured
from . import restaurant_tools as tools

LANGUAGE_NAMES = {
    "en": "English",
    "ta": "Tamil (தமிழ்)",
    "hi": "Hindi (हिन्दी)",
}


def _extract_budget_from_text(text: str) -> Optional[int]:
    # Matches ₹200, Rs 200, 200 rupees, 200 ரூபாய்க்குள், 200 रुपये, under 200, below 150, within 400
    patterns = [
        r"(?:₹|rs\.?|inr|under|below|within|budget)\s*(\d{2,4})",
        r"(\d{2,4})\s*(?:₹|rs\.?|rupees?|ரூபாய்|ரூ|रुपये|रुपए|का|के)",
    ]
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            return int(m.group(1))
    return None


def _extract_terminal_from_text(text: str) -> Optional[str]:
    m = re.search(r"\b(?:terminal\s*|t)(\d)\b", text, re.IGNORECASE)
    if m:
        return f"T{m.group(1)}"
    return None


def _detect_intent_filters(text: str, user: Dict[str, Any]) -> Dict[str, Any]:
    tl = text.lower()
    budget = _extract_budget_from_text(text)
    terminal = _extract_terminal_from_text(text)
    veg_only = any(w in tl for w in ["veg", "vegetarian", "சைவம்", "வெஜ்", "शाकाहारी", "वेज"])
    if "non-veg" in tl or "non veg" in tl or "chicken" in tl:
        veg_only = False
    no_dairy = any(w in tl for w in ["no dairy", "dairy free", "dairy-free", "without dairy", "பால் இல்லை", "डेयरी"])
    spicy = any(w in tl for w in ["spicy", "fiery", "hot", "காரம்", "तीखा", "मसालेदार"])
    quick_match = re.search(r"(\d{1,2})\s*(?:min|minute|minutes|நிமிடம்|मिनट)", tl)
    max_prep = int(quick_match.group(1)) if quick_match else (10 if "quick" in tl or "fast" in tl else None)
    compare_mode = any(w in tl for w in ["compare", "vs", "versus", "ஒப்பிடு", "तुलना"])
    for_two = any(w in tl for w in ["two people", "2 people", "for two", "for 2", "couple", "இருவர்", "दो लोग"])
    where_mode = any(w in tl for w in ["where", "location", "map", "directions", "எங்கே", "कहाँ", "लोकेशन"])
    updates_mode = any(w in tl for w in ["latest update", "sold out", "price history", "available right now"])

    return {
        "budget": budget,
        "terminal": terminal or (user.get("terminal") if any(w in tl for w in ["my terminal", "near me", "my gate", "என் முனையம்", "मेरे टर्मिनल"]) else None),
        "veg_only": veg_only or (user.get("veg_preference") == "veg" and "non" not in tl),
        "dietary": "no_dairy" if no_dairy else None,
        "spicy_only": spicy,
        "max_prep_minutes": max_prep,
        "compare_mode": compare_mode,
        "for_two": for_two,
        "where_mode": where_mode,
        "updates_mode": updates_mode,
        "airport": user.get("airport"),
    }


def _build_cards_from_items(items: List[Dict[str, Any]], reason: str) -> List[Dict[str, Any]]:
    cards = []
    seen = set()
    for item in items:
        key = (item.get("restaurant_id"), item.get("name"))
        if key in seen:
            continue
        seen.add(key)
        cards.append({
            "restaurant_id": item.get("restaurant_id"),
            "restaurant_name": item.get("restaurant_name"),
            "item_name": item.get("name"),
            "price": item.get("price"),
            "is_veg": item.get("is_veg", True),
            "terminal": item.get("terminal"),
            "shop_location": item.get("shop_location"),
            "availability": item.get("availability", "available"),
            "data_source": item.get("data_source", "demo_data"),
            "reason": reason,
            "app_link": item.get("app_link"),
            "maps_url": item.get("maps_url"),
        })
        if len(cards) >= 5:
            break
    return cards


def _fallback_chat(message: str, user: Dict[str, Any], language: str) -> Dict[str, Any]:
    """Honest, live-database-backed assistant used when GEMINI_API_KEY is not configured."""
    filters = _detect_intent_filters(message, user)
    tl = message.lower()

    # Check restaurant comparison
    if filters["compare_mode"]:
        all_names = ["KFC", "Subway", "Domino's", "McDonald's", "Burger King", "Madras Filter & Tiffin", "The Airside Bakery & Brew"]
        picked = [n for n in all_names if n.lower().split("'")[0].split(" ")[0] in tl]
        if len(picked) < 2:
            picked = ["KFC", "Subway"]
        comp = tools.compare_restaurants(picked)
        lines = []
        cards = []
        for r in comp["compared"]:
            cheapest = ", ".join(f"{c['name']} (₹{c['price']})" for c in r["cheapest_items"][:2])
            lines.append(f"- **{r['name']}** ({r['terminal']}, {r['cuisine_type']}): ₹{r['min_price']}–₹{r['max_price']}. Top affordable picks: {cheapest}.")
            if r["cheapest_items"]:
                cards.append({
                    "restaurant_id": r["id"],
                    "restaurant_name": r["name"],
                    "item_name": r["cheapest_items"][0]["name"],
                    "price": r["cheapest_items"][0]["price"],
                    "is_veg": r["cheapest_items"][0]["is_veg"],
                    "terminal": r["terminal"],
                    "shop_location": r.get("airport"),
                    "availability": "available",
                    "data_source": r.get("data_source", "demo_data"),
                    "reason": f"Compared option ({r['available_items_count']} live available items)",
                    "app_link": r["app_link"],
                    "maps_url": r["maps_url"],
                })
        header = {
            "en": "Here is a live database comparison:",
            "ta": "தரவுத்தளத்தின் நேரடி ஒப்பீடு இதோ:",
            "hi": "यहाँ लाइव डेटाबेस तुलना है:",
        }[language]
        return {
            "reply": header + "\n" + "\n".join(lines),
            "recommendations": cards,
            "mode": "demo_rule_based_fallback",
            "language": language,
            "used_tools": ["compare_restaurants"],
        }

    # Check meal combinations for two
    if filters["for_two"]:
        budget = filters["budget"] or 400
        combos = tools.suggest_meal_combinations(
            max_budget=budget,
            people=2,
            veg_only=filters["veg_only"],
            airport=filters["airport"],
            terminal=filters["terminal"],
        )
        if not combos:
            combos = tools.suggest_meal_combinations(max_budget=budget, people=2, veg_only=filters["veg_only"])
        if combos:
            c = combos[0]
            item_desc = " + ".join(f"{i['name']} (₹{i['price']})" for i in c["items"])
            cards = [{
                "restaurant_id": c["restaurant_id"],
                "restaurant_name": c["restaurant_name"],
                "item_name": item_desc,
                "price": c["total_price"],
                "is_veg": filters["veg_only"],
                "terminal": c["terminal"],
                "shop_location": c["terminal"],
                "availability": "available",
                "data_source": "demo_data",
                "reason": f"Verified combo total ₹{c['total_price']} within ₹{budget} (₹{c['remaining_budget']} remaining).",
                "app_link": c["app_link"],
                "maps_url": c["maps_url"],
            }]
            reply = {
                "en": f"For two people within ₹{budget}, I found a verified combination at **{c['restaurant_name']}** ({c['terminal']}): {item_desc}. Total: **₹{c['total_price']}**.",
                "ta": f"₹{budget} பட்ஜெட்டில் இருவருக்கு **{c['restaurant_name']}** ({c['terminal']}) சிறந்த தேர்வு: {item_desc}. மொத்தம்: **₹{c['total_price']}**.",
                "hi": f"₹{budget} के बजट में दो लोगों के लिए **{c['restaurant_name']}** ({c['terminal']}) बढ़िया विकल्प है: {item_desc}. कुल: **₹{c['total_price']}**.",
            }[language]
            return {
                "reply": reply,
                "recommendations": cards,
                "mode": "demo_rule_based_fallback",
                "language": language,
                "used_tools": ["suggest_meal_combinations"],
            }

    # General food search using actual DB records
    items = tools.search_food_items(
        max_price=filters["budget"],
        veg_only=filters["veg_only"],
        dietary=filters["dietary"],
        spicy_only=filters["spicy_only"],
        airport=filters["airport"] if not filters["where_mode"] else None,
        terminal=filters["terminal"],
        max_prep_minutes=filters["max_prep_minutes"],
        available_only=True,
    )
    if not items and filters["airport"]:
        items = tools.search_food_items(
            max_price=filters["budget"],
            veg_only=filters["veg_only"],
            dietary=filters["dietary"],
            spicy_only=filters["spicy_only"],
            max_prep_minutes=filters["max_prep_minutes"],
            available_only=True,
        )

    if not items:
        no_match = {
            "en": "I checked the live AirBite menu database, and no currently available items match all those exact filters. Try raising your budget slightly or broadening your terminal.",
            "ta": "தற்போதைய AirBite மெனுவில் இந்த வடிப்பான்களுக்குப் பொருந்தும் உணவுகள் எதுவும் இல்லை. பட்ஜெட்டை சற்று அதிகரிக்கவும் அல்லது வேறு முனையத்தை முயற்சிக்கவும்.",
            "hi": "मैंने लाइव AirBite मेनू चेक किया, लेकिन इन सभी फ़िल्टर से मेल खाने वाला कोई उपलब्ध आइटम नहीं मिला। कृपया अपना बजट थोड़ा बढ़ाएं या टर्मिनल बदलें।",
        }[language]
        return {
            "reply": no_match,
            "recommendations": [],
            "mode": "demo_rule_based_fallback",
            "language": language,
            "used_tools": ["search_food_items"],
        }

    reason_parts = ["Currently available in live menu"]
    if filters["budget"]:
        reason_parts.append(f"within ₹{filters['budget']}")
    if filters["veg_only"]:
        reason_parts.append("vegetarian")
    if filters["dietary"] == "no_dairy":
        reason_parts.append("dairy-free")
    if filters["spicy_only"]:
        reason_parts.append("spicy")
    if filters["max_prep_minutes"]:
        reason_parts.append(f"ready in ≤{filters['max_prep_minutes']} min")
    reason_text = ", ".join(reason_parts).capitalize() + "."

    cards = _build_cards_from_items(items, reason_text)
    top = cards[0]
    reply = {
        "en": (
            f"Based on live AirBite availability, **{top['restaurant_name']}** ({top['terminal']}) is a great match.\n"
            f"Recommended item: **{top['item_name']}** — **₹{top['price']}**.\n"
            f"Why this recommendation: {reason_text}\n"
            f"I found {len(items)} matching available item(s) below. (Configure `GEMINI_API_KEY` in the backend for full conversational Gemini reasoning.)"
        ),
        "ta": (
            f"நேரடி AirBite தரவுகளின்படி, **{top['restaurant_name']}** ({top['terminal']}) சிறந்த தேர்வு.\n"
            f"பரிந்துரைக்கப்படும் உணவு: **{top['item_name']}** — **₹{top['price']}**.\n"
            f"மொத்தம் {len(items)} உணவுகள் கிடைக்கின்றன. (முழு Gemini உரையாடலுக்கு `GEMINI_API_KEY` அமைக்கவும்.)"
        ),
        "hi": (
            f"लाइव AirBite उपलब्धता के अनुसार, **{top['restaurant_name']}** ({top['terminal']}) एक बेहतरीन विकल्प है।\n"
            f"सुझाया गया आइटम: **{top['item_name']}** — **₹{top['price']}**।\n"
            f"कुल {len(items)} उपलब्ध आइटम मिले। (पूर्ण Gemini अनुभव के लिए `GEMINI_API_KEY` कॉन्फ़िगर करें।)"
        ),
    }[language]

    return {
        "reply": reply,
        "recommendations": cards,
        "mode": "demo_rule_based_fallback",
        "language": language,
        "used_tools": ["search_food_items", "filter_by_budget"],
    }


def chat_with_airbite_ai(
    message: str,
    user: Dict[str, Any],
    language: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    lang = language or user.get("preferred_language", "en")
    if lang not in LANGUAGE_NAMES:
        lang = "en"

    if not is_gemini_configured():
        return _fallback_chat(message, user, lang)

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=GEMINI_API_KEY)
        collected_cards: List[Dict[str, Any]] = []
        used_tools: List[str] = []

        # Define grounded backend tool functions for Gemini
        def tool_search_restaurants(query: str = "", terminal: str = "", cuisine: str = "", veg_only: bool = False) -> dict:
            """Search open airport restaurants from the live AirBite database."""
            used_tools.append("search_restaurants")
            res = tools.search_restaurants(query=query, airport=user.get("airport"), terminal=terminal or None, cuisine=cuisine or None, veg_only=veg_only)
            return {"restaurants": res[:6]}

        def tool_search_food_items(query: str = "", max_price: float = 0, veg_only: bool = False, dietary: str = "", spicy_only: bool = False, terminal: str = "", max_prep_minutes: int = 0) -> dict:
            """Search currently available food items from the live AirBite database."""
            used_tools.append("search_food_items")
            res = tools.search_food_items(
                query=query,
                max_price=max_price if max_price > 0 else None,
                veg_only=veg_only,
                dietary=dietary or None,
                spicy_only=spicy_only,
                airport=user.get("airport"),
                terminal=terminal or None,
                max_prep_minutes=max_prep_minutes if max_prep_minutes > 0 else None,
                available_only=True,
            )
            if not res:
                res = tools.search_food_items(
                    query=query,
                    max_price=max_price if max_price > 0 else None,
                    veg_only=veg_only,
                    dietary=dietary or None,
                    spicy_only=spicy_only,
                    max_prep_minutes=max_prep_minutes if max_prep_minutes > 0 else None,
                    available_only=True,
                )
            collected_cards.extend(_build_cards_from_items(res, "Matched your live AirBite query."))
            return {"items": res[:8]}

        def tool_compare_restaurants(names: list[str]) -> dict:
            """Compare two or more airport restaurants by price, rating, and available items."""
            used_tools.append("compare_restaurants")
            return tools.compare_restaurants(names)

        def tool_check_availability(query: str) -> dict:
            """Check real-time availability (available vs sold_out) of an item or restaurant."""
            used_tools.append("check_availability")
            return {"results": tools.check_availability(query)[:10]}

        def tool_suggest_meal_combinations(max_budget: float, people: int = 1, veg_only: bool = False, terminal: str = "") -> dict:
            """Calculate actual meal combinations within a passenger budget using backend arithmetic."""
            used_tools.append("suggest_meal_combinations")
            combos = tools.suggest_meal_combinations(max_budget=max_budget, people=people, veg_only=veg_only, terminal=terminal or None)
            for c in combos[:2]:
                collected_cards.append({
                    "restaurant_id": c["restaurant_id"],
                    "restaurant_name": c["restaurant_name"],
                    "item_name": " + ".join(f"{i['name']} (₹{i['price']})" for i in c["items"]),
                    "price": c["total_price"],
                    "is_veg": veg_only,
                    "terminal": c["terminal"],
                    "shop_location": c["terminal"],
                    "availability": "available",
                    "data_source": "demo_data",
                    "reason": f"Verified combo total ₹{c['total_price']} within ₹{max_budget}.",
                    "app_link": c["app_link"],
                    "maps_url": c["maps_url"],
                })
            return {"combinations": combos}

        def tool_get_navigation_information(restaurant_name: str) -> dict:
            """Get real airport terminal, shop location, address, and Google Maps link for a restaurant."""
            used_tools.append("get_navigation_information")
            return tools.get_navigation_information(restaurant_name) or {"error": "Restaurant not found."}

        def tool_get_menu_updates() -> dict:
            """Get the latest menu, price, and availability updates."""
            used_tools.append("get_latest_menu_updates")
            return {"updates": tools.get_latest_menu_updates(5), "price_history": tools.get_price_history(limit=5)}

        system_instruction = (
            f"You are 'Ask AirBite AI', a warm, concise airport dining concierge. "
            f"ALWAYS respond in {LANGUAGE_NAMES[lang]} regardless of the user's input language, unless explicitly asked otherwise. "
            f"Passenger context: airport={user.get('airport')}, terminal={user.get('terminal')}, gate={user.get('gate')}, "
            f"budget=₹{user.get('budget')}, veg_preference={user.get('veg_preference')}, dietary={user.get('dietary_requirements')}. "
            f"CRITICAL RULES:\n"
            f"1. ALWAYS call the provided backend tools to fetch live database records.\n"
            f"2. NEVER invent restaurant names, food items, prices, ratings, availability, addresses, or map coordinates.\n"
            f"3. NEVER recommend a sold_out item as currently available.\n"
            f"4. Keep restaurant names and exact numeric prices unchanged during translation.\n"
            f"5. Present recommendations clearly with restaurant name, item name, actual price in ₹, and reason."
        )

        contents = []
        for h in (history or [])[-6:]:
            role = "user" if h.get("role") == "user" else "model"
            if h.get("text"):
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=h["text"])]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=message)]))

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                tools=[
                    tool_search_restaurants,
                    tool_search_food_items,
                    tool_compare_restaurants,
                    tool_check_availability,
                    tool_suggest_meal_combinations,
                    tool_get_navigation_information,
                    tool_get_menu_updates,
                ],
                temperature=0.3,
            ),
        )

        # Deduplicate recommendation cards
        deduped = []
        seen = set()
        for c in collected_cards:
            k = (c.get("restaurant_id"), c.get("item_name"))
            if k not in seen:
                seen.add(k)
                deduped.append(c)

        return {
            "reply": response.text or "Here are the best live options I found for you.",
            "recommendations": deduped[:5],
            "mode": "live",
            "language": lang,
            "used_tools": list(dict.fromkeys(used_tools)),
        }
    except Exception as exc:
        fallback = _fallback_chat(message, user, lang)
        fallback["reply"] += f"\n\n*(Gemini live call note: fell back to live database search — {type(exc).__name__})*"
        return fallback


def translate_text(text: str, target_language: str) -> Dict[str, Any]:
    lang = target_language if target_language in LANGUAGE_NAMES else "en"
    if not is_gemini_configured():
        return {
            "translated_text": text,
            "target_language": lang,
            "mode": "demo_passthrough",
            "note": "Configure GEMINI_API_KEY in backend .env to enable live AI message translation.",
        }
    try:
        from google import genai

        client = genai.Client(api_key=GEMINI_API_KEY)
        prompt = (
            f"Translate the following message into {LANGUAGE_NAMES[lang]}. "
            "Preserve any restaurant names, numeric prices (₹), and terminal codes unchanged. "
            "Output ONLY the translated text.\n\n"
            f"{text}"
        )
        res = client.models.generate_content(model=GEMINI_MODEL, contents=prompt)
        return {
            "translated_text": (res.text or text).strip(),
            "target_language": lang,
            "mode": "live",
        }
    except Exception:
        return {"translated_text": text, "target_language": lang, "mode": "fallback_error"}


def scan_menu_image(image_bytes: bytes, mime_type: str = "image/jpeg") -> Dict[str, Any]:
    """Use Gemini Vision to extract structured menu items for OWNER REVIEW (never auto-publishes)."""
    if not is_gemini_configured():
        return {
            "success": False,
            "mode": "demo_unavailable",
            "message": "GEMINI_API_KEY is not configured in the backend. Add your Gemini API key to enable live Gemini Vision menu scanning, or add items manually below.",
            "extracted_items": [],
        }
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=GEMINI_API_KEY)
        prompt = (
            "Read this restaurant menu image and extract items as a JSON array. "
            "Each element must have: name (string), category (string), price (number in INR), "
            "description (string), is_veg (boolean). Return ONLY valid JSON."
        )
        res = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
        )
        raw = (res.text or "").strip()
        raw = re.sub(r"^```(?:json)?|```$", "", raw, flags=re.MULTILINE).strip()
        items = json.loads(raw)
        if not isinstance(items, list):
            items = []
        return {
            "success": True,
            "mode": "live",
            "message": f"Extracted {len(items)} item(s). Please review and edit carefully before publishing.",
            "extracted_items": items,
        }
    except Exception as exc:
        return {
            "success": False,
            "mode": "error",
            "message": f"Could not scan menu image: {exc}",
            "extracted_items": [],
        }
