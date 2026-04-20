from motor.motor_asyncio import AsyncIOMotorClient
from config import settings

client: AsyncIOMotorClient = None
db = None

async def connect_db():
    global client, db
    client = AsyncIOMotorClient(settings.mongodb_url)
    db = client[settings.db_name]
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.study_plans.create_index("user_id")
    await db.quiz_results.create_index("user_id")
    await db.progress.create_index("user_id")
    print("✅ Connected to MongoDB")

async def close_db():
    global client
    if client:
        client.close()

def get_db():
    return db
