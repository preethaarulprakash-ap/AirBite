from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import create_access_token, get_current_user, public_user
from ..config import ALLOWED_ROLES
from ..database import gen_id, store, utc_now
from ..models import LoginRequest, RegisterOwnerRequest, RegisterPassengerRequest, UpdateProfileRequest
from ..seed_data import hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register/passenger", status_code=status.HTTP_201_CREATED)
def register_passenger(req: RegisterPassengerRequest):
    email = req.email.strip().lower()
    if store.find_one("users", lambda u: u.get("email", "").lower() == email):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    ts = utc_now()
    user = {
        "id": gen_id("usr_p"),
        "role": "passenger",
        "name": req.name.strip(),
        "email": email,
        "password_hash": hash_password(req.password),
        "preferred_language": req.preferred_language,
        "airport": req.airport or "MAA - Chennai International Airport",
        "terminal": req.terminal or "T1",
        "gate": req.gate or "",
        "boarding_time": req.boarding_time or "",
        "budget": req.budget or 400,
        "veg_preference": req.veg_preference or "all",
        "dietary_requirements": req.dietary_requirements,
        "preferred_cuisines": req.preferred_cuisines,
        "created_at": ts,
        "updated_at": ts,
    }
    store.insert("users", user)
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": public_user(user)}


@router.post("/register/owner", status_code=status.HTTP_201_CREATED)
def register_owner(req: RegisterOwnerRequest):
    email = req.email.strip().lower()
    if store.find_one("users", lambda u: u.get("email", "").lower() == email):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    ts = utc_now()
    owner_id = gen_id("usr_o")
    rest_id = gen_id("rest")

    restaurant = {
        "id": rest_id,
        "owner_id": owner_id,
        "name": req.restaurant_name.strip(),
        "brand_key": None,
        "category_type": "airport_local",
        "data_source": "owner_update",
        "source_label": "Owner-Managed Live Menu",
        "last_synced_at": ts,
        "airport": req.airport.strip(),
        "terminal": req.terminal.strip(),
        "shop_location": req.shop_location.strip(),
        "address": f"{req.airport.strip()}, Terminal {req.terminal.strip()}, {req.shop_location.strip()}",
        "latitude": None,
        "longitude": None,
        "contact_phone": (req.contact_phone or "").strip(),
        "cuisine_type": req.cuisine_type.strip(),
        "opening_hours": req.opening_hours.strip(),
        "status": "open",
        "rating": None,
        "description": (req.description or "").strip(),
        "logo_url": (req.logo_url or "").strip(),
        "image_url": (req.image_url or "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80").strip(),
        "menu_categories": ["Signature Dishes", "Beverages"],
        "created_at": ts,
        "updated_at": ts,
    }
    store.insert("restaurants", restaurant)

    user = {
        "id": owner_id,
        "role": "owner",
        "name": req.name.strip(),
        "email": email,
        "password_hash": hash_password(req.password),
        "preferred_language": req.preferred_language,
        "restaurant_id": rest_id,
        "created_at": ts,
        "updated_at": ts,
    }
    store.insert("users", user)

    store.broadcast("restaurant_created", {"restaurant_id": rest_id, "name": restaurant["name"]})
    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": public_user(user),
        "restaurant": restaurant,
    }


@router.post("/login")
def login(req: LoginRequest):
    email = req.email.strip().lower()
    user = store.find_one("users", lambda u: u.get("email", "").lower() == email)
    if not user or not verify_password(req.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if user.get("role") not in ALLOWED_ROLES:
        raise HTTPException(status_code=403, detail="Only passenger and restaurant owner accounts are supported.")

    if req.role and user.get("role") != req.role:
        expected_label = "Passenger" if req.role == "passenger" else "Restaurant Owner"
        raise HTTPException(
            status_code=403,
            detail=f"This email is registered as a different role. Please switch to the {expected_label} tab or use the matching account.",
        )

    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": public_user(user)}


@router.get("/me")
def get_me(user: dict = Depends(get_current_user)):
    return {"user": public_user(user)}


@router.put("/profile")
def update_profile(req: UpdateProfileRequest, user: dict = Depends(get_current_user)):
    patch = {k: v for k, v in req.model_dump().items() if v is not None}
    patch["updated_at"] = utc_now()
    updated = store.update("users", user["id"], patch)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"user": public_user(updated)}
