import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import FRONTEND_ORIGIN, get_system_mode
from .database import store
from .routers import ai, auth, meal_mate, owner, restaurants


@asynccontextmanager
async def lifespan(app: FastAPI):
    store.register_event_loop(asyncio.get_running_loop())
    yield


app = FastAPI(
    title="AIRBITE API",
    description="AI-powered airport food discovery and social dining backend (Passenger & Restaurant Owner roles only).",
    version="2.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    FRONTEND_ORIGIN,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(allowed_origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(restaurants.router)
app.include_router(owner.router)
app.include_router(meal_mate.router)
app.include_router(ai.router)


@app.get("/")
def root():
    return {
        "name": "AIRBITE API",
        "tagline": "Find Your Food. Find Your People. Fly Happy.",
        "status": "ok",
        "mode": get_system_mode(),
    }


@app.get("/api/health")
def health():
    return {"status": "healthy", "mode": get_system_mode()}
