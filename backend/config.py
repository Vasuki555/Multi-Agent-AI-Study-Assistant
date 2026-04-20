from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    mongodb_url: str = "mongodb://localhost:27017"
    db_name: str = "study_assistant"
    # Groq (free, recommended)
    groq_api_key: Optional[str] = None
    groq_model: str = "llama-3.3-70b-versatile"
    # OpenAI (optional fallback)
    openai_api_key: Optional[str] = None
    # HuggingFace (optional)
    huggingface_api_key: Optional[str] = None
    hf_model_id: str = "mistralai/Mistral-7B-Instruct-v0.2"
    # Provider: "groq" | "openai" | "huggingface" | "local"
    llm_provider: str = "groq"
    secret_key: str = "change_me_in_production"
    chroma_persist_dir: str = "./chroma_db"
    fine_tuned_model_dir: str = "./models/fine_tuned"

    class Config:
        env_file = ".env"

settings = Settings()
