"""
RAG (Retrieval-Augmented Generation) utility.
Handles PDF/text ingestion, chunking, embedding, and retrieval via ChromaDB.
"""
import os
import uuid
from typing import List
import chromadb
from pypdf import PdfReader
from config import settings

_chroma_client = None
_docs_collection = None

def _get_collection():
    global _chroma_client, _docs_collection
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        _docs_collection = _chroma_client.get_or_create_collection(
            "user_documents",
            metadata={"hnsw:space": "cosine"},
        )
    return _docs_collection


def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks."""
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i : i + chunk_size])
        if chunk:
            chunks.append(chunk)
    return chunks


def ingest_pdf(file_bytes: bytes, user_id: str, filename: str) -> str:
    """Parse PDF, chunk it, and store in ChromaDB. Returns file_id."""
    import io
    reader = PdfReader(io.BytesIO(file_bytes))
    full_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    return ingest_text(full_text, user_id, filename)


def ingest_text(text: str, user_id: str, source: str) -> str:
    """Chunk plain text and store in ChromaDB. Returns file_id."""
    col = _get_collection()
    chunks = _chunk_text(text)
    if not chunks:
        return str(uuid.uuid4())  # return empty file_id if no chunks

    file_id = str(uuid.uuid4())  # unique ID for this file
    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [{"user_id": user_id, "source": source, "file_id": file_id} for _ in chunks]
    col.add(documents=chunks, metadatas=metadatas, ids=ids)
    return file_id


def retrieve_context(query: str, user_id: str, file_ids: List[str] = None, n_results: int = 4) -> str:
    """Retrieve relevant chunks for a query and return as a context string.
    If file_ids is provided, only retrieve from those specific files."""
    col = _get_collection()
    try:
        where_filter = {"user_id": user_id}
        
        # If file_ids provided, filter by those specific files
        if file_ids and len(file_ids) > 0:
            # ChromaDB supports $in operator for filtering
            where_filter["file_id"] = {"$in": file_ids}
        
        results = col.query(
            query_texts=[query],
            n_results=n_results,
            where=where_filter,
        )
        docs = results["documents"][0] if results["documents"] else []
        if not docs:
            return ""
        return "Relevant notes from your uploaded documents:\n" + "\n---\n".join(docs)
    except Exception:
        return ""


def list_user_sources(user_id: str) -> List[str]:
    """List all document sources uploaded by a user."""
    col = _get_collection()
    try:
        results = col.get(where={"user_id": user_id})
        sources = list({m["source"] for m in results["metadatas"]})
        return sources
    except Exception:
        return []
