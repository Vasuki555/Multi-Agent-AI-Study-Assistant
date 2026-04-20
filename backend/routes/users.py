from fastapi import APIRouter, HTTPException
from models.schemas import UserCreate
from database import get_db
from datetime import datetime
import hashlib, uuid

router = APIRouter(prefix="/api/users", tags=["users"])


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


@router.post("")
async def create_user(body: UserCreate):
    db = get_db()
    existing = await db.users.find_one({"email": body.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = str(uuid.uuid4())
    await db.users.insert_one({
        "user_id": user_id,
        "name": body.name,
        "email": body.email,
        "password_hash": _hash_password(body.password),
        "created_at": datetime.utcnow(),
        "streak_days": 0,
    })
    return {"user_id": user_id, "name": body.name, "email": body.email}


@router.post("/login")
async def login(email: str, password: str):
    db = get_db()
    user = await db.users.find_one({"email": email, "password_hash": _hash_password(password)})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"user_id": user["user_id"], "name": user["name"], "email": user["email"]}


@router.get("/{user_id}")
async def get_user(user_id: str):
    db = get_db()
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.pop("password_hash", None)
    user["_id"] = str(user["_id"])
    return user
