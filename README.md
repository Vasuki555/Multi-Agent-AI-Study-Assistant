# 🎓 Multi-Agent AI Study Assistant - Complete Guide

## 📋 Table of Contents
1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Local Setup](#local-setup)
5. [Usage](#usage)
6. [Deployment](#deployment)
7. [API Reference](#api-reference)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

Full-stack AI study assistant with 5 specialized agents. Built with React, FastAPI, MongoDB, and Groq AI.

**What it does:**
- Smart AI teacher with memory, file uploads, web search
- Personalized study plan generation
- Quiz creation with instant evaluation
- Progress tracking and motivation

**Key Features:**
- ✅ ChatGPT-like experience (memory + files + web search)
- ✅ Exam-style answers (2, 6, 12 marks format)
- ✅ User-specific data (separate chats per user)
- ✅ Free to deploy (Render + Vercel + MongoDB Atlas)

---

## ✨ Features

### 1. Teacher Agent (Learn Page)

**Conversation Memory**
- Remembers last 20 messages
- Natural conversation flow
- Example: Ask "What is recursion?" then "Give another example" - AI remembers context

**File Upload & RAG**
- Upload PDF/TXT/MD per chat
- Each chat has own files
- AI uses your documents
- Example: Upload notes, ask "Explain X from my notes"

**Web Search**
- Auto-searches for latest info
- Keywords: "latest", "current", "2026", "new", "best"
- Cites sources
- Example: "What's the latest Python version in 2026?"

**Exam-Style Answers**
- 2 marks: 2-3 sentences
- 6 marks: 1-2 paragraphs
- 12 marks: Multiple paragraphs
- Example: "Explain OOP for 6 marks"

### 2. Study Planner
- Calculates days until exam
- Generates day-by-day schedule
- Adaptive: 2 days = intensive, 30 days = relaxed
- Track progress

### 3. Quiz Generator
- MCQs, short answers, coding questions
- Instant evaluation
- Quiz history

### 4. Progress Tracker
- Monitor learning
- View scores
- Get motivation

---

## 🛠️ Tech Stack

**Backend:** FastAPI, MongoDB, ChromaDB, Groq API, BeautifulSoup4, PyPDF
**Frontend:** React 18, Vite 5, Axios, Lucide Icons
**Deployment:** Render (backend), Vercel (frontend), MongoDB Atlas (database)

---

## 🚀 Local Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB
- Groq API Key

### Backend
```bash
cd study-assistant/backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt

# Create .env file
MONGODB_URL=mongodb://localhost:27017
DB_NAME=study_assistant
LLM_PROVIDER=groq
GROQ_API_KEY=your_key_here
GROQ_MODEL=llama-3.3-70b-versatile
SECRET_KEY=your_secret
CHROMA_PERSIST_DIR=./chroma_db

# Start server
uvicorn main:app --reload --port 8000
```

Backend: http://localhost:8000
API Docs: http://localhost:8000/docs

### Frontend
```bash
cd study-assistant/frontend
npm install
npm run dev
```

Frontend: http://localhost:3000

---

## 📖 Usage

### Teacher Agent
1. Go to Learn page
2. Type question
3. Get AI response

**Tips:**
- "Explain X for 6 marks" - exam format
- Upload files for personalized answers
- Ask follow-ups (AI remembers)

### Study Planner
1. Go to Planner page
2. Click "New Plan"
3. Enter subject, topics, exam date, hours/day
4. Generate plan
5. Mark days complete

### Quiz
1. Go to Quiz page
2. Select topic and difficulty
3. Generate quiz
4. Answer and submit
5. Get instant evaluation

---

## 🌐 Deployment (20 minutes)

### Step 1: MongoDB Atlas (5 min)
1. Go to mongodb.com/cloud/atlas
2. Create free M0 cluster
3. Create user, whitelist 0.0.0.0/0
4. Get connection string

### Step 2: Render Backend (10 min)
1. Go to render.com
2. New Web Service → Connect GitHub
3. Root: `study-assistant/backend`
4. Build: `pip install -r requirements.txt`
5. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Add env variables:
   - MONGODB_URL
   - DB_NAME=study_assistant
   - LLM_PROVIDER=groq
   - GROQ_API_KEY=your_groq_api_key_here
   - GROQ_MODEL=llama-3.3-70b-versatile
   - SECRET_KEY=random_secret
   - CHROMA_PERSIST_DIR=/opt/render/project/src/chroma_db
7. Deploy, copy URL

### Step 3: Vercel Frontend (5 min)
1. Update `frontend/src/api.js` with backend URL
2. Push to GitHub
3. Go to vercel.com
4. Import repository
5. Root: `study-assistant/frontend`
6. Framework: Vite
7. Build: `npm run build`
8. Output: `dist`
9. Add env: VITE_API_URL=backend_url
10. Deploy

**Cost:** $0/month (free tier)

---

## 📡 API Reference

### Auth
- POST /api/users - Register
- POST /api/users/login - Login

### Chat
- POST /api/chat - Send message

### Study Plan
- POST /api/study-plan - Create
- GET /api/study-plan/{user_id} - Get plans
- DELETE /api/study-plan/{plan_id} - Delete

### Quiz
- POST /api/quiz/generate - Generate
- POST /api/quiz/submit - Submit
- GET /api/quiz/history/{user_id} - History

### Progress
- GET /api/progress/{user_id} - Stats
- GET /api/progress/{user_id}/motivation - Motivation

### Upload
- POST /api/upload - Upload file
- GET /api/upload/{user_id}/sources - Get sources

---

## 📁 Project Structure

```
study-assistant/
├── backend/
│   ├── agents/          # AI agents
│   ├── models/          # Pydantic schemas
│   ├── routes/          # API endpoints
│   ├── utils/           # LLM, memory, RAG, web search
│   ├── main.py          # FastAPI app
│   ├── database.py      # MongoDB
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/       # React pages
│   │   ├── components/  # React components
│   │   ├── context/     # Global state
│   │   └── api.js       # API client
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## 🐛 Troubleshooting

**MongoDB connection failed**
- Check connection string
- Verify IP whitelist (0.0.0.0/0)

**Groq API errors**
- Verify API key
- Check rate limits

**CORS errors**
- Add frontend URL to CORS in main.py

**Backend sleeping (Render free tier)**
- First request takes 30-60 sec
- Upgrade to paid for always-on

**Build failed**
- Check logs
- Verify dependencies
- Check environment variables

---

## 🔒 Security

- ✅ Password hashing
- ✅ JWT authentication
- ✅ CORS configured
- ✅ Environment variables
- ✅ HTTPS enabled
- ✅ User data isolation

---

## 🎯 Features Summary

| Feature | Status |
|---------|--------|
| Conversation Memory | ✅ |
| File Upload (Per-Chat) | ✅ |
| Web Search | ✅ |
| Exam-Style Answers | ✅ |
| Study Planner | ✅ |
| Quiz Generator | ✅ |
| Progress Tracker | ✅ |
| User Authentication | ✅ |
| User-Specific Data | ✅ |

---

## 📞 Support

Issues? Check:
1. Troubleshooting section
2. API documentation
3. Deployment logs
4. Environment variables

---

## 🎉 Credits

- Groq API - LLM
- MongoDB Atlas - Database
- ChromaDB - Vector store
- FastAPI - Backend
- React + Vite - Frontend
- Render - Backend hosting
- Vercel - Frontend hosting

---

**Ready to deploy! Follow deployment steps above.** 🚀

**Local:** http://localhost:3000
**Deployed:** https://your-app.vercel.app

---

*Version 1.0.0 | April 2026*
