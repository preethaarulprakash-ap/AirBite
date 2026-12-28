# AIRBITE — Find Your Food. Find Your People. Fly Happy.

Luxurious **navy blue & white** AI-powered airport food discovery and social dining platform built with **React + Vite + Tailwind CSS + i18next**, **FastAPI**, **optional Cloud Firestore**, and **Google Gemini (`google-genai`)**.

## Key Features Implemented

1. **Two Roles Only (No Admin Anywhere)**
   - **Passenger** & **Restaurant Owner** authentication and strict backend/frontend role guards.
   - Zero admin login, registration, dashboard, routes, or collections.
2. **Passenger-Only Ask AirBite AI**
   - Completely hidden for logged-out visitors and restaurant owners.
   - Grounded in live database tools (never invents restaurants, prices, availability, or coordinates).
   - Returns structured recommendation cards with working **Open Restaurant** and **Google Maps** links.
   - Multilingual (English, Tamil, Hindi) with localized suggestion chips.
   - Honest clearly-labelled live-database fallback when `GEMINI_API_KEY` is not yet configured.
3. **Working Voice Input (Microphone)**
   - Web Speech API with language-aware codes (`en-IN`, `ta-IN`, `hi-IN`).
   - Clear Idle, Listening, Processing, and Error states + permission/unsupported browser handling.
   - Never auto-sends — places text into the input for review and editing.
4. **Full Multilingual Website (i18next)**
   - Instant switching between **English** (`en.json`), **Tamil** (`ta.json`), and **Hindi** (`hi.json`).
   - Persisted across sessions for visitors and saved to user profile for logged-in accounts.
5. **Real-Time Restaurant Owner Portal**
   - Add/edit/delete items, edit prices (with automatic price history), toggle `Available` / `Sold Out`, bulk availability updates, open/closed restaurant toggle, and categories.
   - Instant live updates via Server-Sent Events (SSE) reflected immediately on passenger pages without refresh.
   - Optional Gemini Vision menu scanner (extracts draft items for owner review before publishing).
6. **Honest Brand Adapters**
   - Separate integration adapters for **KFC**, **Subway**, **Domino's**, **McDonald's**, and **Burger King** that report clearly whether official API keys are configured instead of pretending.
7. **Solo Bite & Meal Mate**
   - Natural-language search, budget/terminal/veg filters, side-by-side restaurant comparison.
   - Mutual-consent Meal Mate matching with privacy controls, in-app chat, message translation, and block/report actions.

## Quick Start

### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo Credentials
- **Passenger:** `passenger@airbite.demo` / `passenger123`
- **Restaurant Owner:** `owner@airbite.demo` / `owner123` (Madras Filter & Tiffin)

## Enabling Live Gemini & Firestore
Edit `backend/.env`:
- `GEMINI_API_KEY` — Enables full live Gemini function calling, multilingual translation, and Gemini Vision menu scanning.
- `FIREBASE_CREDENTIALS_PATH` — Path to Firebase Admin service account JSON to mirror data to Cloud Firestore.
- `KFC_API_KEY`, `SUBWAY_API_KEY`, `DOMINOS_API_KEY`, `MCDONALDS_API_KEY`, `BURGER_KING_API_KEY` — Authorised partner API keys when available.
