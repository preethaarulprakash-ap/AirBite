import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

JWT_SECRET = os.getenv("AIRBITE_JWT_SECRET", "airbite-dev-secret-change-in-production-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 48

FRONTEND_ORIGIN = os.getenv("AIRBITE_FRONTEND_ORIGIN", "http://localhost:5173")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()
FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "").strip()

GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()

BRAND_API_KEYS = {
    "kfc": os.getenv("KFC_API_KEY", "").strip(),
    "subway": os.getenv("SUBWAY_API_KEY", "").strip(),
    "dominos": os.getenv("DOMINOS_API_KEY", "").strip(),
    "mcdonalds": os.getenv("MCDONALDS_API_KEY", "").strip(),
    "burger_king": os.getenv("BURGER_KING_API_KEY", "").strip(),
}

DATA_FILE = BASE_DIR / "data" / "airbite_store.json"
UPLOAD_DIR = BASE_DIR / "data" / "uploads"

SUPPORTED_LANGUAGES = {"en", "ta", "hi"}
ALLOWED_ROLES = {"passenger", "owner"}


def is_firestore_configured() -> bool:
    return bool(FIREBASE_CREDENTIALS_PATH and Path(FIREBASE_CREDENTIALS_PATH).exists())


def is_gemini_configured() -> bool:
    return bool(GEMINI_API_KEY)


def get_system_mode() -> dict:
    return {
        "database": "firestore" if is_firestore_configured() else "demo_local_store",
        "gemini": "live" if is_gemini_configured() else "demo_rule_based_fallback",
        "gemini_model": GEMINI_MODEL if is_gemini_configured() else None,
        "maps": "google_maps_configured" if GOOGLE_MAPS_API_KEY else "google_maps_public_links",
        "roles_supported": sorted(list(ALLOWED_ROLES)),
        "languages_supported": sorted(list(SUPPORTED_LANGUAGES)),
    }
