from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from database import connect_db, close_db
from routes import chat, study_plan, quiz, progress, upload, users


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    yield
    await close_db()


app = FastAPI(
    title="Multi-Agent Study Assistant API",
    description="AI-powered study assistant with Planner, Teacher, Quiz, Evaluator, and Motivator agents.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Add validation error handler to see what's wrong
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    print(f"[VALIDATION ERROR] {exc.errors()}")
    print(f"[REQUEST BODY] {await request.body()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": exc.errors(), "body": exc.body},
    )


# Register routes
app.include_router(users.router)
app.include_router(chat.router)
app.include_router(study_plan.router)
app.include_router(quiz.router)
app.include_router(progress.router)
app.include_router(upload.router)


@app.get("/")
async def root():
    return {
        "message": "Multi-Agent Study Assistant API",
        "agents": ["planner", "teacher", "quiz", "evaluator", "motivator"],
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return {"status": "ok"}
