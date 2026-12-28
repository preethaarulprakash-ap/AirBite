from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import require_passenger
from ..database import gen_id, store, utc_now
from ..models import (
    BlockReportRequest,
    MatchRequestCreate,
    MatchRequestRespond,
    MealMateProfileRequest,
    MessageCreateRequest,
    TranslateRequest,
)
from ..services.gemini_service import translate_text

router = APIRouter(prefix="/api/meal-mate", tags=["Meal Mate"])


def _blocked_user_ids(user_id: str) -> set:
    blocked = set()
    for b in store.list("blocks"):
        if b.get("user_id") == user_id:
            blocked.add(b.get("target_user_id"))
        if b.get("target_user_id") == user_id:
            blocked.add(b.get("user_id"))
    return blocked


def _compatibility_score(me: dict, other: dict) -> tuple[int, list[str]]:
    score = 0
    reasons = []
    if me.get("airport") == other.get("airport"):
        score += 20
        reasons.append("Same airport")
    if me.get("terminal") == other.get("terminal"):
        score += 30
        reasons.append(f"Same terminal ({other.get('terminal')})")
    diff = abs(me.get("budget", 0) - other.get("budget", 0))
    if diff <= 100:
        score += 20
        reasons.append("Similar budget")
    elif diff <= 200:
        score += 10
    if me.get("veg_preference") == other.get("veg_preference") or "all" in (me.get("veg_preference"), other.get("veg_preference")):
        score += 15
        reasons.append("Compatible food preference")
    common_cuisines = set(me.get("preferred_cuisines", [])) & set(other.get("preferred_cuisines", []))
    if common_cuisines:
        score += 10
        reasons.append(f"Shared cuisine: {', '.join(list(common_cuisines)[:2])}")
    if me.get("preferred_language") == other.get("preferred_language"):
        score += 5
        reasons.append("Same language")
    return min(score, 100), reasons


@router.get("/profile")
def get_my_profile(user: dict = Depends(require_passenger)):
    profile = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == user["id"])
    return {"profile": profile}


@router.put("/profile")
def upsert_my_profile(req: MealMateProfileRequest, user: dict = Depends(require_passenger)):
    ts = utc_now()
    display_name = user["name"].split(" ")[0]
    parts = user["name"].split(" ")
    if len(parts) > 1:
        display_name = f"{parts[0]} {parts[1][0]}."

    existing = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == user["id"])
    doc = {
        "user_id": user["id"],
        "display_name": display_name,
        "bio": (req.bio or "").strip(),
        "budget": req.budget,
        "veg_preference": req.veg_preference,
        "preferred_cuisines": req.preferred_cuisines,
        "preferred_language": req.preferred_language,
        "airport": req.airport,
        "terminal": req.terminal,
        "available_time": req.available_time,
        "is_active": req.is_active,
        "show_terminal_only": req.show_terminal_only,
        "updated_at": ts,
    }
    if existing:
        store.update("meal_mate_profiles", user["id"], doc, id_field="user_id")
    else:
        store.insert("meal_mate_profiles", doc, id_field="user_id")
    return {"profile": doc}


@router.get("/candidates")
def list_candidates(user: dict = Depends(require_passenger)):
    my_profile = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == user["id"])
    if not my_profile:
        my_profile = {
            "airport": user.get("airport"),
            "terminal": user.get("terminal"),
            "budget": user.get("budget", 350),
            "veg_preference": user.get("veg_preference", "all"),
            "preferred_cuisines": user.get("preferred_cuisines", []),
            "preferred_language": user.get("preferred_language", "en"),
        }
    blocked = _blocked_user_ids(user["id"])
    candidates = []
    for p in store.list("meal_mate_profiles"):
        if p.get("user_id") == user["id"] or p.get("user_id") in blocked or not p.get("is_active", True):
            continue
        score, reasons = _compatibility_score(my_profile, p)
        # Never expose email, phone, or sensitive personal info
        candidates.append({
            "user_id": p["user_id"],
            "display_name": p["display_name"],
            "bio": p.get("bio", ""),
            "budget": p["budget"],
            "veg_preference": p["veg_preference"],
            "preferred_cuisines": p.get("preferred_cuisines", []),
            "preferred_language": p["preferred_language"],
            "airport": p["airport"],
            "terminal": p["terminal"],
            "available_time": p.get("available_time", ""),
            "compatibility_score": score,
            "match_reasons": reasons,
        })
    candidates.sort(key=lambda x: x["compatibility_score"], reverse=True)
    return {"candidates": candidates}


@router.post("/requests", status_code=status.HTTP_201_CREATED)
def send_match_request(req: MatchRequestCreate, user: dict = Depends(require_passenger)):
    if req.target_user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot send a match request to yourself.")
    if req.target_user_id in _blocked_user_ids(user["id"]):
        raise HTTPException(status_code=403, detail="Unable to send a request to this user.")

    existing = store.find_one(
        "match_requests",
        lambda r: (
            (r["from_user_id"] == user["id"] and r["to_user_id"] == req.target_user_id)
            or (r["from_user_id"] == req.target_user_id and r["to_user_id"] == user["id"])
        )
        and r.get("status") in ("pending", "accepted"),
    )
    if existing:
        raise HTTPException(status_code=409, detail="A request or active match already exists.")

    from_profile = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == user["id"])
    to_profile = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == req.target_user_id)
    doc = {
        "id": gen_id("mreq"),
        "from_user_id": user["id"],
        "from_display_name": from_profile["display_name"] if from_profile else user["name"].split(" ")[0],
        "to_user_id": req.target_user_id,
        "to_display_name": to_profile["display_name"] if to_profile else "Passenger",
        "message": (req.message or "").strip(),
        "status": "pending",
        "created_at": utc_now(),
    }
    store.insert("match_requests", doc)
    return {"request": doc}


@router.get("/requests")
def get_requests(user: dict = Depends(require_passenger)):
    incoming = store.list("match_requests", lambda r: r["to_user_id"] == user["id"] and r["status"] == "pending")
    outgoing = store.list("match_requests", lambda r: r["from_user_id"] == user["id"] and r["status"] == "pending")
    return {"incoming": incoming, "outgoing": outgoing}


@router.post("/requests/{request_id}/respond")
def respond_to_request(request_id: str, req: MatchRequestRespond, user: dict = Depends(require_passenger)):
    mreq = store.get_by_id("match_requests", request_id)
    if not mreq or mreq["to_user_id"] != user["id"]:
        raise HTTPException(status_code=404, detail="Match request not found.")
    if mreq["status"] != "pending":
        raise HTTPException(status_code=400, detail="This request has already been answered.")

    new_status = "accepted" if req.action == "accept" else "rejected"
    store.update("match_requests", request_id, {"status": new_status})

    match_doc = None
    if new_status == "accepted":
        match_doc = {
            "id": gen_id("match"),
            "user_ids": [mreq["from_user_id"], mreq["to_user_id"]],
            "names": {
                mreq["from_user_id"]: mreq["from_display_name"],
                mreq["to_user_id"]: mreq["to_display_name"],
            },
            "status": "active",
            "created_at": utc_now(),
        }
        store.insert("matches", match_doc)
    return {"status": new_status, "match": match_doc}


@router.get("/matches")
def get_matches(user: dict = Depends(require_passenger)):
    blocked = _blocked_user_ids(user["id"])
    matches = []
    for m in store.list("matches", lambda x: user["id"] in x.get("user_ids", []) and x.get("status") == "active"):
        other_id = next((uid for uid in m["user_ids"] if uid != user["id"]), None)
        if not other_id or other_id in blocked:
            continue
        other_profile = store.find_one("meal_mate_profiles", lambda p: p.get("user_id") == other_id)
        matches.append({
            "id": m["id"],
            "partner_id": other_id,
            "partner_name": m["names"].get(other_id, "Passenger"),
            "partner_terminal": other_profile.get("terminal") if other_profile else "",
            "partner_language": other_profile.get("preferred_language", "en") if other_profile else "en",
            "created_at": m["created_at"],
        })
    return {"matches": matches}


@router.get("/matches/{match_id}/messages")
def get_messages(match_id: str, user: dict = Depends(require_passenger)):
    m = store.get_by_id("matches", match_id)
    if not m or user["id"] not in m.get("user_ids", []):
        raise HTTPException(status_code=404, detail="Match conversation not found.")
    msgs = store.list("messages", lambda msg: msg.get("match_id") == match_id)
    msgs.sort(key=lambda x: x.get("created_at", ""))
    return {"messages": msgs}


@router.post("/matches/{match_id}/messages", status_code=status.HTTP_201_CREATED)
def send_message(match_id: str, req: MessageCreateRequest, user: dict = Depends(require_passenger)):
    m = store.get_by_id("matches", match_id)
    if not m or user["id"] not in m.get("user_ids", []):
        raise HTTPException(status_code=404, detail="Match conversation not found.")
    msg = {
        "id": gen_id("msg"),
        "match_id": match_id,
        "sender_id": user["id"],
        "sender_name": m["names"].get(user["id"], user["name"].split(" ")[0]),
        "text": req.text.strip(),
        "created_at": utc_now(),
    }
    store.insert("messages", msg)
    return {"message": msg}


@router.post("/translate")
def translate_message(req: TranslateRequest, user: dict = Depends(require_passenger)):
    return translate_text(req.text, req.target_language)


@router.post("/safety")
def block_or_report(req: BlockReportRequest, user: dict = Depends(require_passenger)):
    if req.action == "block":
        store.insert("blocks", {
            "id": gen_id("blk"),
            "user_id": user["id"],
            "target_user_id": req.target_user_id,
            "created_at": utc_now(),
        })
        return {"status": "blocked"}
    store.insert("reports", {
        "id": gen_id("rpt"),
        "user_id": user["id"],
        "target_user_id": req.target_user_id,
        "reason": req.reason or "",
        "created_at": utc_now(),
    })
    return {"status": "reported"}
