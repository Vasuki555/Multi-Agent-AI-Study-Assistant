from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ── User ──────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    created_at: datetime


# ── Chat / Orchestrator ───────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    message: str
    user_id: str
    session_id: str
    subject: str = "General"
    intent: Optional[str] = None
    extra: Optional[dict] = None


# ── Study Plan ────────────────────────────────────────────────────────────────
class StudyPlanRequest(BaseModel):
    user_id: str
    subject: str
    topics: List[str]
    exam_date: str
    hours_per_day: float = 3.0


# ── Quiz ──────────────────────────────────────────────────────────────────────
class QuizRequest(BaseModel):
    user_id: str
    topic: str
    subject: str
    quiz_type: str = "mcq"
    difficulty: str = "medium"
    count: int = Field(default=5, ge=1, le=20)


class QuizAnswer(BaseModel):
    question_id: int
    answer: str

class QuizSubmission(BaseModel):
    user_id: str
    subject: str
    quiz_id: str
    questions: List[dict]
    answers: List[QuizAnswer]


# ── Progress ──────────────────────────────────────────────────────────────────
class ProgressUpdate(BaseModel):
    user_id: str
    subject: str
    topic: str
    score: float
    time_spent_minutes: int = 0
