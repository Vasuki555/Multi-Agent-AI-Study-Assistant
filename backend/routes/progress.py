from fastapi import APIRouter
from agents import motivator_agent
from database import get_db
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("/{user_id}")
async def get_progress(user_id: str):
    db = get_db()
    # Aggregate progress across subjects
    cursor = db.progress.find({"user_id": user_id})
    subjects = []
    all_scores = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        scores = doc.get("scores", [])
        avg = sum(scores) / len(scores) if scores else 0
        doc["avg_score"] = round(avg, 1)
        subjects.append(doc)
        all_scores.extend(scores)

    overall_avg = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0

    # Calculate streak
    streak = await _calculate_streak(user_id, db)

    return {
        "user_id": user_id,
        "subjects": subjects,
        "overall_avg": overall_avg,
        "streak_days": streak,
        "total_quizzes": sum(s.get("total_quizzes", 0) for s in subjects),
    }


@router.get("/{user_id}/motivation")
async def get_motivation(user_id: str):
    db = get_db()
    progress_cursor = db.progress.find({"user_id": user_id})
    all_scores = []
    weak_topics = []
    strong_topics = []

    async for doc in progress_cursor:
        scores = doc.get("scores", [])
        avg = sum(scores) / len(scores) if scores else 0
        if avg < 60:
            weak_topics.append(doc.get("subject", ""))
        elif avg >= 80:
            strong_topics.append(doc.get("subject", ""))
        all_scores.extend(scores)

    recent = sorted(all_scores)[-5:] if all_scores else []
    overall_avg = round(sum(all_scores) / len(all_scores), 1) if all_scores else 0
    streak = await _calculate_streak(user_id, db)

    progress_data = {
        "stats": {"avg_score": overall_avg, "total_quizzes": len(all_scores)},
        "recent_scores": recent,
        "streak_days": streak,
        "weak_topics": weak_topics,
        "strong_topics": strong_topics,
    }
    return await motivator_agent.run(user_id=user_id, progress_data=progress_data)


async def _calculate_streak(user_id: str, db) -> int:
    """Count consecutive days with activity."""
    cursor = db.quiz_results.find({"user_id": user_id}).sort("submitted_at", -1).limit(30)
    dates = set()
    async for doc in cursor:
        dates.add(doc["submitted_at"].date())

    streak = 0
    today = datetime.utcnow().date()
    for i in range(30):
        if (today - timedelta(days=i)) in dates:
            streak += 1
        else:
            break
    return streak
