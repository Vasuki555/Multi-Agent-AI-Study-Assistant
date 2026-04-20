"""
Planner Agent — generates a structured, day-by-day study plan.
"""
from utils.llm_client import call_llm
import json
import re
from datetime import datetime, timedelta

SYSTEM_PROMPT = """You are an expert academic study planner. 
Given a subject, syllabus topics, and exam date, you create a detailed, realistic, 
day-by-day study plan. 

CRITICAL: You MUST return ONLY valid JSON, nothing else. No markdown, no explanations.
Start your response with { and end with }."""


async def run(subject: str, topics: list[str], exam_date: str, hours_per_day: float = 3.0) -> dict:
    # Calculate actual days until exam
    try:
        exam_dt = datetime.strptime(exam_date, "%d/%m/%Y")
        today = datetime.now()
        days_until_exam = (exam_dt - today).days
        days_until_exam = max(1, days_until_exam)  # at least 1 day
    except:
        try:
            exam_dt = datetime.strptime(exam_date, "%Y-%m-%d")
            today = datetime.now()
            days_until_exam = (exam_dt - today).days
            days_until_exam = max(1, days_until_exam)
        except:
            days_until_exam = 30  # fallback
    
    topics_str = "\n".join(f"- {t}" for t in topics)
    prompt = f"""Create a study plan for:
Subject: {subject}
Exam Date: {exam_date}
Days until exam: {days_until_exam}
Available hours per day: {hours_per_day}
Topics to cover:
{topics_str}

IMPORTANT: Create a plan for EXACTLY {days_until_exam} days (from today until the exam date).
If there are only a few days, prioritize the most important topics and create an intensive study schedule.

Return ONLY this JSON structure (no markdown, no extra text):
{{
  "total_days": {days_until_exam},
  "daily_plan": [
    {{
      "day": 1,
      "date": "YYYY-MM-DD",
      "topics": ["topic1"],
      "tasks": ["Read chapter X", "Solve 10 problems"],
      "hours": {hours_per_day},
      "priority": "high"
    }}
  ],
  "milestones": ["Day 1: Complete basics", "Final day: Revision"],
  "tips": ["Study tip 1"]
}}

Create {days_until_exam} daily entries in the daily_plan array."""

    raw = await call_llm(prompt, SYSTEM_PROMPT, max_tokens=2048)

    # Try to extract JSON from response
    parsed = _extract_json(raw)
    if parsed:
        # Ensure total_days matches actual days
        parsed["total_days"] = days_until_exam
        return parsed
    
    # Fallback: generate a simple plan
    print(f"⚠️ Planner agent failed to return valid JSON. Raw response: {raw[:200]}")
    return _generate_fallback_plan(subject, topics, exam_date, hours_per_day, days_until_exam)


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response, handling markdown code blocks."""
    # Remove markdown code blocks (```json and ```)
    text = re.sub(r'```json\s*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'```\s*', '', text)
    text = text.strip()
    
    # Try direct parse first
    try:
        return json.loads(text)
    except:
        pass
    
    # Find JSON object with proper nesting
    brace_count = 0
    start_idx = text.find('{')
    if start_idx == -1:
        return None
    
    for i in range(start_idx, len(text)):
        if text[i] == '{':
            brace_count += 1
        elif text[i] == '}':
            brace_count -= 1
            if brace_count == 0:
                try:
                    return json.loads(text[start_idx:i+1])
                except:
                    pass
    
    return None


def _generate_fallback_plan(subject: str, topics: list[str], exam_date: str, hours_per_day: float, days_until_exam: int = None) -> dict:
    """Generate a simple fallback plan when LLM fails."""
    if days_until_exam is None:
        try:
            exam_dt = datetime.strptime(exam_date, "%d/%m/%Y")
            days_until_exam = (exam_dt - datetime.now()).days
            days_until_exam = max(1, days_until_exam)
        except:
            try:
                exam_dt = datetime.strptime(exam_date, "%Y-%m-%d")
                days_until_exam = (exam_dt - datetime.now()).days
                days_until_exam = max(1, days_until_exam)
            except:
                days_until_exam = 30
    
    # Use the actual days until exam
    days_needed = days_until_exam
    daily_plan = []
    
    # Distribute topics across available days
    topics_per_day = max(1, len(topics) // days_needed) if days_needed > 0 else len(topics)
    
    topic_idx = 0
    for day in range(1, days_needed + 1):
        date = (datetime.now() + timedelta(days=day-1)).strftime("%Y-%m-%d")
        
        # Assign topics for this day
        day_topics = []
        for _ in range(topics_per_day):
            if topic_idx < len(topics):
                day_topics.append(topics[topic_idx])
                topic_idx += 1
        
        # If no topics left, review previous topics
        if not day_topics and topics:
            day_topics = [f"Review: {topics[min(topic_idx - 1, len(topics) - 1)]}"]
        
        # Determine priority based on days remaining
        if day <= days_needed * 0.3:  # First 30%
            priority = "high"
        elif day <= days_needed * 0.7:  # Middle 40%
            priority = "medium"
        else:  # Last 30%
            priority = "high"  # Revision is high priority
        
        # Create tasks based on day position
        if day == days_needed:  # Last day
            tasks = [
                "Quick revision of all topics",
                "Review important formulas/concepts",
                "Relax and stay confident"
            ]
        elif day_topics:
            tasks = [
                f"Study {', '.join(day_topics)}",
                "Practice problems and exercises",
                "Make summary notes"
            ]
        else:
            tasks = ["Review all previous topics", "Practice mock tests"]
        
        daily_plan.append({
            "day": day,
            "date": date,
            "topics": day_topics if day_topics else ["Revision"],
            "tasks": tasks,
            "hours": hours_per_day,
            "priority": priority
        })
    
    # Generate appropriate milestones based on duration
    if days_needed <= 3:
        milestones = [
            f"Day 1: Cover core concepts",
            f"Day {days_needed}: Final revision"
        ]
    elif days_needed <= 7:
        milestones = [
            "First 2 days: Core concepts",
            "Middle days: Practice and examples",
            "Last day: Revision and mock test"
        ]
    else:
        milestones = [
            f"Week 1: Cover {topics[0] if topics else 'basics'}",
            f"Week 2: Practice and review",
            f"Final days: Intensive revision"
        ]
    
    # Tips based on time available
    if days_needed <= 3:
        tips = [
            "Focus on high-priority topics only",
            "Use active recall and practice",
            "Get adequate sleep before exam",
            "Stay calm and confident"
        ]
    else:
        tips = [
            "Take regular breaks every hour",
            "Review previous day's notes before starting",
            "Practice with real problems daily",
            "Get enough sleep and take breaks"
        ]
    
    return {
        "total_days": days_needed,
        "daily_plan": daily_plan,
        "milestones": milestones,
        "tips": tips
    }
