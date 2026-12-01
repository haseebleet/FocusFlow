# FocusFlow — Gamified Study Planner with Attention-Aware Break Reminders

**Course:** Human-Computer Interaction (HCI) — Final-Year BSSE Project (Project #4)  
**Student:** Muhammad Haseeb (`BSEF23M524`)  
**Repository:** https://github.com/haseebleet/FocusFlow

---

## Project Overview

**FocusFlow** is a full-stack web application designed around empirical student survey findings (`N = 10`). Standard fixed 25/5 Pomodoro timers interrupt deep flow and ignore natural energy fluctuations, while manipulative gamified apps trigger streak anxiety and notification fatigue. FocusFlow solves these problems with:

- **Attention-Aware Break Engine:** Locally monitors privacy-safe signals — tab switching (`Page Visibility API`), idle time, optional typing cadence (timing only, never keystroke content), and strictly opt-in webcam fatigue check (**OFF by default**).
- **Adaptive Break Reminders:** Customizable tone (`Gentle & Calm`, `Coach / Action-Oriented`, `Minimal / Silent`), customizable sensitivity (`Relaxed`, `Balanced`, `Proactive`), Flow count-up mode, and `Snooze 10m (I'm in Flow)` protection.
- **Flexible Study Planner:** Courses, deadlines, priority tags, bite-sized sub-task breakdowns (solving overwhelm), and flexible daily scheduling.
- **Ethical, Zero-Guilt Gamification:** XP & levels (rewarding mindful breaks too), daily streaks protected by **2 Flexible Rest Days/week**, milestone badges, **Cooperative Shared Study Challenges** (no toxic leaderboards), and a one-click **Minimalist Mode**.

---

## Technology Stack

- **Backend:** Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + SQLite/PostgreSQL + JWT (`python-jose`, `bcrypt`) + `pytest`
- **Frontend:** React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + React Router v7 + Axios + Recharts + Lucide React

---

## Repository Structure

```text
focusflow/
├── backend/                  # FastAPI REST API, SQLAlchemy models, services & pytest suite
│   ├── app/
│   │   ├── api/v1/endpoints/ # auth, planner, sessions, gamification
│   │   ├── core/             # config, database, security, exceptions
│   │   ├── models/           # User, UserPreferences, Course, StudyTask, FocusSession, Gamification, Challenges
│   │   ├── schemas/          # Pydantic v2 request/response schemas
│   │   └── services/         # gamification_service, seed_service
│   └── tests/                # End-to-end API tests
├── frontend/                 # React 19 + TypeScript + Vite + Tailwind CSS v4 SPA
│   └── src/
│       ├── components/       # ProtectedRoute
│       ├── contexts/         # AuthContext
│       ├── layouts/          # PublicLayout, WorkspaceLayout
│       ├── pages/            # Home, Login, Register, Dashboard, Planner, FocusSession, Rewards, Analytics, Settings
│       ├── services/         # Axios client & FocusFlow API service
│       └── types/            # Shared TypeScript interfaces
└── README.md
```

---

## Quick Start

### 1. Backend (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Health Check: `http://127.0.0.1:8000/health`
- Swagger API Docs: `http://127.0.0.1:8000/docs`
- Run Tests: `pytest -v`

### 2. Frontend (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

- Local Web App: `http://localhost:5173`
- One-Click Demo Login: Click **"Try Interactive Demo"** on the landing page or **"Launch Pre-Seeded Demo Student Account"** on `/login`.
