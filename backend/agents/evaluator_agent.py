"""
Evaluator Agent — scores answers and gives detailed, constructive feedback.
"""
import json, re
from utils.llm_client import call_llm
from utils.memory import save_to_long_term

SYSTEM_PROMPT = """You are a fair, constructive academic evaluator.
Evaluate student answers thoroughly:
- Be encouraging but honest
- Point out exactly what was right and what was wrong
- Explain the correct answer clearly
- Give actionable improvement tips
- Score fairly based on understanding shown, not just exact wording"""


async def evaluate_answer(
    question: str,
    student_answer: str,
    correct_answer: str,
    question_type: str,
    user_id: str,
    subject: str = "",
) -> dict:
    prompt = f"""Evaluate this student answer:

Question: {question}
Question Type: {question_type}
Student's Answer: {student_answer}
Reference Answer: {correct_answer}
Subject: {subject}

Return JSON:
{{
  "score": <0-100>,
  "grade": "A|B|C|D|F",
  "is_correct": true/false,
  "feedback": "Detailed feedback...",
  "what_was_right": ["point1", "point2"],
  "what_was_wrong": ["point1"],
  "correct_explanation": "Full explanation of the correct answer...",
  "improvement_tips": ["tip1", "tip2"],
  "related_topics": ["topic to review"]
}}"""

    raw = await call_llm(prompt, SYSTEM_PROMPT, max_tokens=1000)
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    result = {}
    if match:
        try:
            result = json.loads(match.group())
        except json.JSONDecodeError:
            result = {"raw": raw, "score": 0}
    else:
        result = {"raw": raw, "score": 0}

    # Save evaluation to long-term memory
    score = result.get("score", 0)
    save_to_long_term(
        user_id,
        f"Quiz on '{question[:60]}': scored {score}/100",
        {"agent": "evaluator", "subject": subject, "score": str(score)},
    )
    return result


async def evaluate_quiz_batch(questions: list, answers: list, user_id: str, subject: str) -> dict:
    """Evaluate a full quiz and return aggregate results."""
    evaluations = []
    total_score = 0

    for q, a in zip(questions, answers):
        eval_result = await evaluate_answer(
            question=q.get("question", ""),
            student_answer=a.get("answer", ""),
            correct_answer=q.get("correct_answer") or q.get("sample_answer", ""),
            question_type=q.get("type", "mcq"),
            user_id=user_id,
            subject=subject,
        )
        evaluations.append({**eval_result, "question_id": q.get("id")})
        total_score += eval_result.get("score", 0)

    avg_score = total_score / len(questions) if questions else 0
    return {
        "total_questions": len(questions),
        "average_score": round(avg_score, 1),
        "grade": _score_to_grade(avg_score),
        "evaluations": evaluations,
        "passed": avg_score >= 60,
    }


def _score_to_grade(score: float) -> str:
    if score >= 90: return "A"
    if score >= 80: return "B"
    if score >= 70: return "C"
    if score >= 60: return "D"
    return "F"
