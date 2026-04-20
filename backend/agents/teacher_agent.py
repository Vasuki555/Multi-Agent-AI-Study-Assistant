"""
Teacher Agent — explains concepts with examples, analogies, and step-by-step breakdowns.
Supports RAG from uploaded notes and web search for current information.
Adapts answer length based on marks/answer type (exam-style responses).
"""
import re
from utils.llm_client import call_llm
from utils.rag import retrieve_context
from utils.memory import build_context_prompt, add_to_short_term, save_to_long_term
from utils.web_search import should_search_web, search_and_summarize

SYSTEM_PROMPT = """You are an expert, patient, and engaging teacher. 
Your goal is to explain concepts clearly at the student's level.
- Use simple language first, then go deeper if asked
- Always include a real-world example
- Use step-by-step breakdowns for complex topics
- End with a quick summary and suggest what to study next
- If the student seems confused, try a different analogy
- When using web search results, cite the sources
- Combine information from conversation history, uploaded files, and web search
- IMPORTANT: Adapt answer length based on marks or answer type specified by the student"""


def detect_answer_format(question: str) -> dict:
    """
    Detect if the question specifies marks or answer type.
    Returns: {"type": "marks/short/long/none", "value": int/str, "instruction": str}
    """
    question_lower = question.lower()
    
    # Check for marks (2 marks, 6 marks, 12 marks, etc.)
    marks_pattern = r'(\d+)\s*marks?'
    marks_match = re.search(marks_pattern, question_lower)
    if marks_match:
        marks = int(marks_match.group(1))
        if marks <= 2:
            return {
                "type": "marks",
                "value": marks,
                "instruction": f"Provide a concise answer suitable for {marks} marks (2-3 sentences, key points only)"
            }
        elif marks <= 5:
            return {
                "type": "marks",
                "value": marks,
                "instruction": f"Provide a moderate answer suitable for {marks} marks (1 paragraph, main concept + example)"
            }
        elif marks <= 10:
            return {
                "type": "marks",
                "value": marks,
                "instruction": f"Provide a detailed answer suitable for {marks} marks (2-3 paragraphs, concept + examples + explanation)"
            }
        else:
            return {
                "type": "marks",
                "value": marks,
                "instruction": f"Provide a comprehensive answer suitable for {marks} marks (multiple paragraphs, full explanation + examples + diagrams/steps)"
            }
    
    # Check for answer type keywords
    if any(word in question_lower for word in ['short answer', 'briefly', 'in brief', 'one line', 'define']):
        return {
            "type": "short",
            "value": "short",
            "instruction": "Provide a SHORT answer (2-4 sentences maximum, direct and concise)"
        }
    
    if any(word in question_lower for word in ['long answer', 'detailed', 'in detail', 'elaborate', 'explain fully', 'comprehensive']):
        return {
            "type": "long",
            "value": "long",
            "instruction": "Provide a LONG, DETAILED answer (multiple paragraphs with examples, explanations, and step-by-step breakdown)"
        }
    
    if any(word in question_lower for word in ['very short', 'one word', 'single word', 'yes or no']):
        return {
            "type": "very_short",
            "value": "very_short",
            "instruction": "Provide a VERY SHORT answer (1-2 sentences or single word/phrase if applicable)"
        }
    
    return {"type": "none", "value": None, "instruction": ""}


async def run(
    question: str,
    subject: str,
    session_id: str,
    user_id: str,
    detail_level: str = "medium",  # simple | medium | detailed
    file_ids: list = None,  # specific files to use for RAG
) -> str:
    # Detect answer format requirements
    format_info = detect_answer_format(question)
    
    # Build context from multiple sources
    context_parts = []
    
    # 1. Conversation history (previous messages)
    memory_ctx = build_context_prompt(session_id, user_id, question)
    if memory_ctx:
        context_parts.append(memory_ctx)
    
    # 2. Uploaded files (RAG)
    rag_ctx = retrieve_context(question, user_id, file_ids=file_ids or [])
    if rag_ctx:
        context_parts.append(rag_ctx)
    
    # 3. Web search (for current/latest information)
    if should_search_web(question):
        web_ctx = await search_and_summarize(question)
        if web_ctx:
            context_parts.append(web_ctx)

    context = "\n\n".join(context_parts)

    # Base level instruction
    level_instruction = {
        "simple": "Explain as if to a 10-year-old. Use very simple words and fun analogies.",
        "medium": "Explain clearly for a high school or undergraduate student.",
        "detailed": "Give a thorough, in-depth explanation with technical details and proofs where relevant.",
    }.get(detail_level, "")

    # Build prompt based on answer format
    if format_info["type"] != "none":
        # Exam-style answer with specific format
        prompt = f"""Subject: {subject}
{level_instruction}

{context}

Student question: {question}

IMPORTANT - ANSWER FORMAT REQUIREMENT:
{format_info["instruction"]}

{"For " + str(format_info["value"]) + " marks questions:" if format_info["type"] == "marks" else ""}
- Structure your answer appropriately for the marks/format specified
- Include only the most relevant information
- Use bullet points or numbered lists if appropriate
- Be precise and exam-focused

Provide your answer now:"""

    else:
        # Regular detailed answer
        prompt = f"""Subject: {subject}
{level_instruction}

{context}

Student question: {question}

Provide a clear explanation with:
1. Core concept explanation
2. A real-world example
3. Step-by-step breakdown (if applicable)
4. Quick summary
5. What to study next

If you used web search results, mention the sources at the end."""

    # Adjust max tokens based on answer format
    max_tokens = 1500  # default
    if format_info["type"] == "very_short":
        max_tokens = 100
    elif format_info["type"] == "short":
        max_tokens = 300
    elif format_info["type"] == "marks":
        # Scale tokens based on marks: ~100 tokens per mark
        max_tokens = min(format_info["value"] * 100, 2000)
    elif format_info["type"] == "long":
        max_tokens = 2000

    response = await call_llm(prompt, SYSTEM_PROMPT, max_tokens=max_tokens)

    # Update memory
    add_to_short_term(session_id, "user", question)
    add_to_short_term(session_id, "assistant", response)
    save_to_long_term(user_id, f"Learned about: {question[:100]}", {"subject": subject, "agent": "teacher"})

    return response
