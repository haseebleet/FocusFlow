import json
import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.gamification import ChallengeMember, GamificationProfile, StudyChallenge
from app.models.planner import Course, StudyTask
from app.models.session import FocusSession
from app.models.user import User, UserPreferences


DEMO_EMAIL = "haseeb.student@focusflow.edu"
DEMO_PASSWORD = "FocusFlow2026!"


def ensure_demo_user_seeded(db: Session) -> User:
    """Create a realistic pre-populated BSSE final-year student demo account if absent."""
    existing = db.query(User).filter(User.email == DEMO_EMAIL).first()
    if existing:
        return existing

    user = User(
        email=DEMO_EMAIL,
        full_name="Muhammad Haseeb",
        password_hash=hash_password(DEMO_PASSWORD),
        role="student",
    )
    db.add(user)
    db.flush()

    prefs = UserPreferences(
        user_id=user.id,
        default_focus_minutes=35,
        default_break_minutes=5,
        reminder_tone="gentle",
        reminder_sensitivity="balanced",
        detect_tab_switch=True,
        detect_idle=True,
        detect_typing_rhythm=True,
        detect_webcam_opt_in=False,
        manual_timer_only=False,
        minimalist_mode=False,
        daily_goal_minutes=120,
        rest_days_per_week=2,
        personal_motivation_goal="Finish FYP Thesis Chapter 3 and ace HCI finals with calm, consistent daily blocks.",
    )
    db.add(prefs)

    today = date.today()
    profile = GamificationProfile(
        user_id=user.id,
        total_xp=640,
        level=3,
        current_streak=5,
        longest_streak=7,
        rest_days_remaining=2,
        last_study_date=today.isoformat(),
        badges_unlocked_json=json.dumps(["first_focus", "healthy_breaker", "study_squad"]),
    )
    db.add(profile)

    c_fyp = Course(user_id=user.id, name="Final Year Project (Thesis)", code="FYP-401", color="#4F46E5")
    c_hci = Course(user_id=user.id, name="Human-Computer Interaction", code="SE-412", color="#0D9488")
    c_algo = Course(user_id=user.id, name="Design & Analysis of Algorithms", code="CS-308", color="#D97706")
    db.add_all([c_fyp, c_hci, c_algo])
    db.flush()

    t1 = StudyTask(
        user_id=user.id,
        course_id=c_fyp.id,
        title="Draft FYP Chapter 3: Methodology & System Architecture",
        description="Break the chapter into three calm writing blocks so it doesn't feel overwhelming.",
        due_date=(today + timedelta(days=2)).isoformat(),
        priority="high",
        status="in_progress",
        estimated_blocks=3,
        completed_blocks=1,
        scheduled_for_today=True,
        subtasks_json=json.dumps([
            {"id": str(uuid.uuid4()), "title": "Outline architecture diagram layers", "done": True},
            {"id": str(uuid.uuid4()), "title": "Write data flow & privacy model section", "done": False},
            {"id": str(uuid.uuid4()), "title": "Review citations and figures", "done": False},
        ]),
    )
    t2 = StudyTask(
        user_id=user.id,
        course_id=c_hci.id,
        title="Revise Nielsen's 10 Usability Heuristics & WCAG 2.2",
        description="Prepare concise notes and examples for the upcoming HCI viva.",
        due_date=(today + timedelta(days=1)).isoformat(),
        priority="high",
        status="todo",
        estimated_blocks=2,
        completed_blocks=0,
        scheduled_for_today=True,
        subtasks_json=json.dumps([
            {"id": str(uuid.uuid4()), "title": "Review visibility & error prevention examples", "done": False},
            {"id": str(uuid.uuid4()), "title": "Practice SUS score calculation", "done": False},
        ]),
    )
    t3 = StudyTask(
        user_id=user.id,
        course_id=c_algo.id,
        title="Solve 4 Dynamic Programming Practice Problems",
        description="Timed coding practice with zero phone notifications.",
        due_date=(today + timedelta(days=4)).isoformat(),
        priority="medium",
        status="todo",
        estimated_blocks=2,
        completed_blocks=0,
        scheduled_for_today=False,
        subtasks_json=json.dumps([
            {"id": str(uuid.uuid4()), "title": "0/1 Knapsack & Coin Change", "done": False},
            {"id": str(uuid.uuid4()), "title": "Longest Common Subsequence", "done": False},
        ]),
    )
    t4 = StudyTask(
        user_id=user.id,
        course_id=c_hci.id,
        title="Analyze Student Survey Responses (N=10)",
        description="Synthesize attention span and gamification preferences from Google Forms CSV.",
        due_date=(today - timedelta(days=1)).isoformat(),
        priority="medium",
        status="done",
        estimated_blocks=2,
        completed_blocks=2,
        scheduled_for_today=False,
        subtasks_json=json.dumps([
            {"id": str(uuid.uuid4()), "title": "Tally quantitative charts", "done": True},
            {"id": str(uuid.uuid4()), "title": "Extract qualitative pain points", "done": True},
        ]),
        completed_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    db.add_all([t1, t2, t3, t4])
    db.flush()

    now = datetime.now(timezone.utc)
    historical_sessions = [
        (5, 40, 5, 1, 0, 0, 1, 1, 0, 96, 105, t4.id, "Deep focus on survey synthesis."),
        (4, 30, 5, 2, 1, 0, 1, 1, 0, 86, 85, t1.id, "Outlined FYP methodology."),
        (3, 45, 7, 1, 0, 1, 1, 1, 0, 93, 115, t1.id, "Flow mode felt natural without abrupt alarms."),
        (2, 35, 5, 3, 1, 1, 2, 1, 1, 79, 85, t2.id, "Snoozed once during flow, took break after chapter."),
        (1, 50, 8, 0, 0, 0, 1, 1, 0, 100, 125, t4.id, "Best session this week!"),
        (0, 35, 5, 1, 1, 0, 1, 1, 0, 90, 95, t1.id, "Morning study block after Fajr."),
    ]
    for days_ago, mins, brk, tabs, idle, typing, shown, acc, snz, score, xp, tid, note in historical_sessions:
        started = now - timedelta(days=days_ago, hours=2)
        db.add(
            FocusSession(
                user_id=user.id,
                task_id=tid,
                mode="adaptive" if days_ago % 2 == 0 else "flow",
                planned_minutes=mins,
                actual_minutes=mins,
                break_minutes=brk,
                tab_switches=tabs,
                idle_events=idle,
                typing_drift_events=typing,
                break_prompts_shown=shown,
                break_prompts_accepted=acc,
                break_prompts_snoozed=snz,
                attention_score=score,
                xp_earned=xp,
                notes=note,
                started_at=started,
                ended_at=started + timedelta(minutes=mins + brk),
            )
        )

    challenge = StudyChallenge(
        creator_id=user.id,
        title="Finals Week Calm Sprint (BSSE Cohort)",
        description="Cooperative group goal: log 600 focused minutes together this week — no rankings, just mutual support.",
        invite_code="CALM2026",
        target_minutes=600,
        current_minutes=395,
        start_date=(today - timedelta(days=3)).isoformat(),
        end_date=(today + timedelta(days=4)).isoformat(),
    )
    db.add(challenge)
    db.flush()

    db.add_all([
        ChallengeMember(challenge_id=challenge.id, user_id=user.id, display_name="Muhammad Haseeb", contributed_minutes=185),
        ChallengeMember(challenge_id=challenge.id, user_id="peer-ayesha", display_name="Ayesha K.", contributed_minutes=120),
        ChallengeMember(challenge_id=challenge.id, user_id="peer-bilal", display_name="Bilal R.", contributed_minutes=90),
    ])

    db.commit()
    db.refresh(user)
    return user
