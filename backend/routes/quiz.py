from fastapi import APIRouter, HTTPException
from models.schemas import QuizRequest, QuizSubmission
from agents import quiz_agent, evaluator_agent
from database import get_db
from datetime import datetime
import uuid

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


@router.post("/generate")
async def generate_quiz(body: QuizRequest):
    result = await quiz_agent.run(
        topic=body.topic,
        subject=body.subject,
        user_id=body.user_id,
        quiz_type=body.quiz_type,
        difficulty=body.difficulty,
        count=body.count,
    )
    # Store quiz in DB
    db = get_db()
    quiz_id = str(uuid.uuid4())
    await db.quizzes.insert_one({
        "quiz_id": quiz_id,
        "user_id": body.user_id,
        "subject": body.subject,
        "topic": body.topic,
        "questions": result.get("questions", []),
        "created_at": datetime.utcnow(),
    })
    return {**result, "quiz_id": quiz_id}


@router.post("/submit")
async def submit_quiz(body: QuizSubmission):
    answers_list = [{"answer": a.answer} for a in body.answers]
    evaluation = await evaluator_agent.evaluate_quiz_batch(
        questions=body.questions,
        answers=answers_list,
        user_id=body.user_id,
        subject=body.subject,
    )
    # Save result
    db = get_db()
    await db.quiz_results.insert_one({
        "user_id": body.user_id,
        "quiz_id": body.quiz_id,
        "subject": body.subject,
        "score": evaluation["average_score"],
        "grade": evaluation["grade"],
        "passed": evaluation["passed"],
        "evaluations": evaluation["evaluations"],
        "submitted_at": datetime.utcnow(),
    })
    # Update progress
    await db.progress.update_one(
        {"user_id": body.user_id, "subject": body.subject},
        {
            "$push": {"scores": evaluation["average_score"]},
            "$inc": {"total_quizzes": 1},
            "$set": {"last_activity": datetime.utcnow()},
        },
        upsert=True,
    )
    return evaluation


@router.get("/history/{user_id}")
async def quiz_history(user_id: str, subject: str = None):
    db = get_db()
    query = {"user_id": user_id}
    if subject:
        query["subject"] = subject
    cursor = db.quiz_results.find(query).sort("submitted_at", -1).limit(20)
    results = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        results.append(doc)
    return results
