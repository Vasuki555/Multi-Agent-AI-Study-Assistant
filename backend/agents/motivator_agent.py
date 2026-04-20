"""
Motivator Agent — analyzes progress and delivers personalized encouragement + insights.
"""
from utils.llm_client import call_llm
from utils.memory import retrieve_long_term

SYSTEM_PROMPT = """You are an enthusiastic, empathetic study coach and motivator.
Your role is to:
- Celebrate wins (big and small)
- Identify patterns in the student's performance
- Give specific, actionable improvement advice
- Keep the student motivated without being fake or over-the-top
- Be like a supportive friend who also happens to be an expert tutor"""


async def run(user_id: str, progress_data: dict) -> dict:
    # Pull relevant memories
    memories = retrieve_long_term(user_id, "quiz scores study progress", n_results=10)
    memory_str = "\n".join(f"- {m}" for m in memories) if memories else "No history yet."

    stats = progress_data.get("stats", {})
    recent_scores = progress_data.get("recent_scores", [])
    streak = progress_data.get("streak_days", 0)
    weak_topics = progress_data.get("weak_topics", [])
    strong_topics = progress_data.get("strong_topics", [])

    prompt = f"""Student Progress Summary:
- Study streak: {streak} days
- Average score: {stats.get('avg_score', 'N/A')}%
- Total quizzes taken: {stats.get('total_quizzes', 0)}
- Strong topics: {', '.join(strong_topics) or 'None identified yet'}
- Weak topics: {', '.join(weak_topics) or 'None identified yet'}
- Recent scores: {recent_scores}

Past learning history:
{memory_str}

Provide a motivational analysis with:
1. A personalized motivational message (2-3 sentences)
2. Top 3 specific improvement suggestions
3. What they should focus on this week
4. A daily study tip
5. An encouraging quote

Return as JSON:
{{
  "message": "...",
  "improvements": ["...", "...", "..."],
  "weekly_focus": "...",
  "daily_tip": "...",
  "quote": "...",
  "streak_message": "...",
  "predicted_score": <estimated exam score 0-100>
}}"""

    import json, re
    raw = await call_llm(prompt, SYSTEM_PROMPT, max_tokens=800)
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    return {"message": raw, "improvements": [], "daily_tip": "", "quote": ""}
