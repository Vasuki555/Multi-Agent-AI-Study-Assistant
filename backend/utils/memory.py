"""
Agent Memory System
- Short-term: in-memory conversation history per session
- Long-term: MongoDB-persisted summaries + ChromaDB vector store
"""
from collections import defaultdict
from datetime import datetime
from typing import List, Dict
import chromadb
from config import settings

# Short-term: session_id -> list of {role, content}
_short_term: Dict[str, List[Dict]] = defaultdict(list)

# ChromaDB for long-term semantic memory
_chroma_client = None
_memory_collection = None

def _get_chroma():
    global _chroma_client, _memory_collection
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        _memory_collection = _chroma_client.get_or_create_collection("agent_memory")
    return _memory_collection


def add_to_short_term(session_id: str, role: str, content: str):
    """Add a message to short-term memory. Keeps last 20 turns."""
    _short_term[session_id].append({"role": role, "content": content, "ts": datetime.utcnow().isoformat()})
    if len(_short_term[session_id]) > 20:
        _short_term[session_id] = _short_term[session_id][-20:]


def get_short_term(session_id: str) -> List[Dict]:
    return _short_term.get(session_id, [])


def clear_short_term(session_id: str):
    _short_term.pop(session_id, None)


def save_to_long_term(user_id: str, content: str, metadata: dict = None):
    """Embed and store a memory in ChromaDB."""
    col = _get_chroma()
    doc_id = f"{user_id}_{datetime.utcnow().timestamp()}"
    col.add(
        documents=[content],
        metadatas=[{**(metadata or {}), "user_id": user_id, "ts": datetime.utcnow().isoformat()}],
        ids=[doc_id],
    )


def retrieve_long_term(user_id: str, query: str, n_results: int = 5) -> List[str]:
    """Retrieve relevant long-term memories for a user."""
    col = _get_chroma()
    try:
        results = col.query(
            query_texts=[query],
            n_results=n_results,
            where={"user_id": user_id},
        )
        return results["documents"][0] if results["documents"] else []
    except Exception:
        return []


def build_context_prompt(session_id: str, user_id: str, query: str) -> str:
    """Build a context string from short + long term memory."""
    short = get_short_term(session_id)
    long_mems = retrieve_long_term(user_id, query)

    parts = []
    if long_mems:
        parts.append("Relevant past context:\n" + "\n".join(f"- {m}" for m in long_mems))
    if short:
        history = "\n".join(f"{m['role'].upper()}: {m['content']}" for m in short[-6:])
        parts.append(f"Recent conversation:\n{history}")
    return "\n\n".join(parts)
