from fastapi import APIRouter, HTTPException
from models.schemas import StudyPlanRequest
from agents import planner_agent
from database import get_db
from datetime import datetime

router = APIRouter(prefix="/api/study-plan", tags=["study-plan"])


@router.post("")
async def create_study_plan(body: StudyPlanRequest):
    plan = await planner_agent.run(
        subject=body.subject,
        topics=body.topics,
        exam_date=body.exam_date,
        hours_per_day=body.hours_per_day,
    )
    db = get_db()
    doc = {
        "user_id": body.user_id,
        "subject": body.subject,
        "exam_date": body.exam_date,
        "plan": plan,
        "created_at": datetime.utcnow(),
        "completed_days": [],
    }
    result = await db.study_plans.insert_one(doc)
    return {"plan_id": str(result.inserted_id), **plan}


@router.get("/{user_id}")
async def get_study_plans(user_id: str):
    db = get_db()
    cursor = db.study_plans.find({"user_id": user_id}).sort("created_at", -1)
    plans = []
    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        plans.append(doc)
    return plans


@router.patch("/{plan_id}/complete-day")
async def mark_day_complete(plan_id: str, day: int, user_id: str):
    from bson import ObjectId
    db = get_db()
    await db.study_plans.update_one(
        {"_id": ObjectId(plan_id), "user_id": user_id},
        {"$addToSet": {"completed_days": day}},
    )
    return {"status": "updated"}


@router.delete("/{plan_id}")
async def delete_study_plan(plan_id: str, user_id: str):
    from bson import ObjectId
    db = get_db()
    result = await db.study_plans.delete_one({"_id": ObjectId(plan_id), "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {"status": "deleted"}
