"""
Quiz Agent — generates MCQs, short-answer, and coding questions.
"""
import json, re
from utils.llm_client import call_llm
from utils.rag import retrieve_context

SYSTEM_PROMPT = """You are an expert quiz creator for educational purposes.
Create challenging but fair questions that test deep understanding, not just memorization.
Always return valid JSON. Include clear, unambiguous questions."""


async def run(
    topic: str,
    subject: str,
    user_id: str,
    quiz_type: str = "mcq",       # mcq | short_answer | coding | mixed
    difficulty: str = "medium",    # easy | medium | hard
    count: int = 5,
) -> dict:
    rag_ctx = retrieve_context(topic, user_id)
    context_note = f"\nUse this context from student's notes if relevant:\n{rag_ctx}\n" if rag_ctx else ""

    type_instructions = {
        "mcq": "Generate multiple-choice questions with 4 options (A-D) and one correct answer.",
        "short_answer": "Generate short-answer questions requiring 2-3 sentence responses.",
        "coding": "Generate coding problems with clear requirements and expected output.",
        "mixed": "Mix of MCQ, short-answer, and one coding question.",
    }.get(quiz_type, "Generate multiple-choice questions.")

    prompt = f"""Subject: {subject}
Topic: {topic}
Difficulty: {difficulty}
{context_note}
{type_instructions}

Generate exactly {count} questions. Return JSON:
{{
  "topic": "{topic}",
  "difficulty": "{difficulty}",
  "questions": [
    {{
      "id": 1,
      "type": "mcq",
      "question": "...",
      "options": {{"A": "...", "B": "...", "C": "...", "D": "..."}},
      "correct_answer": "A",
      "explanation": "Why A is correct..."
    }},
    {{
      "id": 2,
      "type": "short_answer",
      "question": "...",
      "sample_answer": "...",
      "key_points": ["point1", "point2"]
    }},
    {{
      "id": 3,
      "type": "coding",
      "question": "...",
      "starter_code": "def solution():\\n    pass",
      "expected_output": "...",
      "hints": ["hint1"]
    }}
  ]
}}"""

    raw = await call_llm(prompt, SYSTEM_PROMPT, max_tokens=2000)
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    return {"raw": raw, "error": "Could not parse quiz JSON"}
