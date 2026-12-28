from fastapi import APIRouter, Depends

from ..auth import require_passenger
from ..services.gemini_service import chat_with_airbite_ai, translate_text
from ..models import AiChatRequest, TranslateRequest
from ..config import is_gemini_configured, GEMINI_MODEL

router = APIRouter(prefix="/api/ai", tags=["Ask AirBite AI"])


@router.get("/status")
def ai_status(user: dict = Depends(require_passenger)):
    return {
        "available": True,
        "mode": "live" if is_gemini_configured() else "demo_rule_based_fallback",
        "model": GEMINI_MODEL if is_gemini_configured() else None,
        "user_language": user.get("preferred_language", "en"),
    }


@router.post("/chat")
def ai_chat(req: AiChatRequest, user: dict = Depends(require_passenger)):
    """Strictly accessible ONLY to authenticated passengers."""
    return chat_with_airbite_ai(
        message=req.message,
        user=user,
        language=req.language or user.get("preferred_language", "en"),
        history=req.conversation_history,
    )


@router.post("/translate")
def ai_translate(req: TranslateRequest, user: dict = Depends(require_passenger)):
    return translate_text(req.text, req.target_language)
