"""
Central Orchestrator — routes requests to the appropriate agent(s).
Maintains session context and coordinates multi-agent workflows.
"""
from typing import Optional
from agents import planner_agent, teacher_agent, quiz_agent, evaluator_agent, motivator_agent
from utils.memory import add_to_short_term, save_to_long_term

# Intent detection keywords
INTENT_MAP = {
    "plan": ["plan", "schedule", "study plan", "timetable", "organize", "prepare for exam"],
    "teach": ["explain", "what is", "how does", "teach me", "understand", "concept", "help me learn"],
    "quiz": ["quiz", "test me", "question", "practice", "exam", "challenge"],
    "evaluate": ["evaluate", "check my answer", "grade", "score", "is this correct"],
    "motivate": ["motivate", "progress", "how am i doing", "encourage", "tips", "improve"],
}


def detect_intent(message: str) -> str:
    """Simple keyword-based intent detection."""
    msg_lower = message.lower()
    for intent, keywords in INTENT_MAP.items():
        if any(kw in msg_lower for kw in keywords):
            return intent
    return "teach"  # default to teacher agent


async def handle_message(
    message: str,
    user_id: str,
    session_id: str,
    subject: str = "General",
    intent: Optional[str] = None,
    extra: Optional[dict] = None,
) -> dict:
    """
    Main entry point. Routes to the right agent and returns a structured response.
    extra: additional params like exam_date, topics, quiz_type, etc.
    """
    extra = extra or {}
    if not intent:
        intent = detect_intent(message)

    response = {"intent": intent, "agent": "", "content": None, "error": None}

    try:
        if intent == "plan":
            response["agent"] = "planner"
            result = await planner_agent.run(
                subject=subject,
                topics=extra.get("topics", [message]),
                exam_date=extra.get("exam_date", "in 30 days"),
                hours_per_day=extra.get("hours_per_day", 3.0),
            )
            response["content"] = result

        elif intent == "teach":
            response["agent"] = "teacher"
            result = await teacher_agent.run(
                question=message,
                subject=subject,
                session_id=session_id,
                user_id=user_id,
                detail_level=extra.get("detail_level", "medium"),
                file_ids=extra.get("file_ids", []),
            )
            response["content"] = result

        elif intent == "quiz":
            response["agent"] = "quiz"
            result = await quiz_agent.run(
                topic=extra.get("topic", message),
                subject=subject,
                user_id=user_id,
                quiz_type=extra.get("quiz_type", "mcq"),
                difficulty=extra.get("difficulty", "medium"),
                count=extra.get("count", 5),
            )
            response["content"] = result

        elif intent == "evaluate":
            response["agent"] = "evaluator"
            if extra.get("batch"):
                result = await evaluator_agent.evaluate_quiz_batch(
                    questions=extra["questions"],
                    answers=extra["answers"],
                    user_id=user_id,
                    subject=subject,
                )
            else:
                result = await evaluator_agent.evaluate_answer(
                    question=extra.get("question", message),
                    student_answer=extra.get("student_answer", message),
                    correct_answer=extra.get("correct_answer", ""),
                    question_type=extra.get("question_type", "short_answer"),
                    user_id=user_id,
                    subject=subject,
                )
            response["content"] = result

        elif intent == "motivate":
            response["agent"] = "motivator"
            result = await motivator_agent.run(
                user_id=user_id,
                progress_data=extra.get("progress_data", {}),
            )
            response["content"] = result

        else:
            # Fallback to teacher
            response["agent"] = "teacher"
            result = await teacher_agent.run(
                question=message,
                subject=subject,
                session_id=session_id,
                user_id=user_id,
            )
            response["content"] = result

    except Exception as e:
        response["error"] = str(e)

    return response
