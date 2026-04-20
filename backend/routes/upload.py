from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from utils.rag import ingest_pdf, ingest_text, list_user_sources

router = APIRouter(prefix="/api/upload", tags=["upload"])


@router.post("")
async def upload_document(
    file: UploadFile = File(...),
    user_id: str = Form(...),
):
    """Upload a PDF or text file to be used for RAG."""
    content = await file.read()
    filename = file.filename or "document"

    if filename.lower().endswith(".pdf"):
        file_id = ingest_pdf(content, user_id, filename)
    elif filename.lower().endswith((".txt", ".md")):
        file_id = ingest_text(content.decode("utf-8", errors="ignore"), user_id, filename)
    else:
        raise HTTPException(status_code=400, detail="Only PDF, TXT, and MD files are supported.")

    return {"message": f"Uploaded '{filename}' successfully", "source": filename, "file_id": file_id}


@router.get("/{user_id}/sources")
async def get_sources(user_id: str):
    sources = list_user_sources(user_id)
    return {"sources": sources}
