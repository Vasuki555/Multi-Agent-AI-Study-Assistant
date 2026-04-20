from fastapi import APIRouter, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from models.schemas import ChatMessage
from agents.orchestrator import handle_message

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def chat(body: ChatMessage):
    """Main chat endpoint — auto-routes to the right agent."""
    try:
        print(f"[CHAT] Received request: {body.dict()}")  # Debug log
        result = await handle_message(
            message=body.message,
            user_id=body.user_id,
            session_id=body.session_id,
            subject=body.subject,
            intent=body.intent,
            extra=body.extra,
        )
        return result
    except Exception as e:
        print(f"[CHAT ERROR] {str(e)}")  # Debug log
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
