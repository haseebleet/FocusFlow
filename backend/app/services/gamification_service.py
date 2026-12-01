import json
from datetime import date, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.gamification import ChallengeMember, GamificationProfile
from app.models.planner import StudyTask
from app.models.session import FocusSession
from app.models.user import User
from app.schemas.gamification import BadgeInfo, GamificationResponse

XP_PER_LEVEL = 250


def compute_level(total_xp: int) -> tuple[int, int, int]:
    """Return (level, xp_in_current_level, xp_for_next_level)."""
    level = (total_xp // XP_PER_LEVEL) + 1
    xp_in_level = total_xp % XP_PER_LEVEL
    return level, xp_in_level, XP_PER_LEVEL


def compute_attention_score(
    actual_minutes: int,
    tab_switches: int,
    idle_events: int,
    typing_drift_events: int,
    break_prompts_accepted: int,
) -> int:
    """Deterministic, transparent attention score (40-100) rewarding healthy breaks."""
    penalty = (tab_switches * 4) + (idle_events * 6) + (typing_drift_events * 3)
    bonus = min(break_prompts_accepted * 5, 10)
    base = 100 - penalty + bonus
    if actual_minutes >= 25 and tab_switches == 0 and idle_events == 0:
        base = min(100, base + 5)
    return max(40, min(100, base))


def compute_session_xp(actual_minutes: int, break_minutes: int, attention_score: int) -> int:
    """Reward steady focus + taking healthy breaks (never punishes resting)."""
    focus_xp = actual_minutes * 2
    healthy_break_bonus = 15 if break_minutes >= 3 else 0
    quality_bonus = 10 if attention_score >= 85 else 0
    return focus_xp + healthy_break_bonus + quality_bonus


def update_streak_with_rest_days(profile: GamificationProfile, study_day: date, rest_days_per_week: int) -> None:
    """Update daily streak using flexible rest-day shields to prevent streak guilt."""
    today_str = study_day.isoformat()
    if profile.last_study_date == today_str:
        return

    if not profile.last_study_date:
        profile.current_streak = 1
    else:
        last_day = date.fromisoformat(profile.last_study_date)
        gap_days = (study_day - last_day).days
        if gap_days == 1:
            profile.current_streak += 1
        elif gap_days > 1:
            missed_days = gap_days - 1
            if missed_days <= profile.rest_days_remaining:
                profile.rest_days_remaining -= missed_days
                profile.current_streak += 1
            else:
                profile.current_streak = 1
                profile.rest_days_remaining = rest_days_per_week

    profile.last_study_date = today_str
    if profile.current_streak > profile.longest_streak:
        profile.longest_streak = profile.current_streak


def evaluate_badges(db: Session, user: User, profile: GamificationProfile) -> list[BadgeInfo]:
    sessions_count = db.query(func.count(FocusSession.id)).filter(FocusSession.user_id == user.id).scalar() or 0
    total_focus_mins = db.query(func.coalesce(func.sum(FocusSession.actual_minutes), 0)).filter(
        FocusSession.user_id == user.id
    ).scalar() or 0
    healthy_breaks = db.query(func.coalesce(func.sum(FocusSession.break_prompts_accepted), 0)).filter(
        FocusSession.user_id == user.id
    ).scalar() or 0
    done_tasks = db.query(func.count(StudyTask.id)).filter(
        StudyTask.user_id == user.id, StudyTask.status == "done"
    ).scalar() or 0
    flow_sessions = db.query(func.count(FocusSession.id)).filter(
        FocusSession.user_id == user.id, FocusSession.actual_minutes >= 40
    ).scalar() or 0
    challenges_joined = db.query(func.count(ChallengeMember.id)).filter(
        ChallengeMember.user_id == user.id
    ).scalar() or 0

    badge_defs = [
        ("first_focus", "First Focus Block", "Complete your very first focus session.", "Flame", sessions_count, 1),
        ("deep_flow", "Deep Flow Builder", "Complete 3 focused sessions of 40+ minutes.", "Brain", flow_sessions, 3),
        ("healthy_breaker", "Mindful Rest", "Accept 3 attention-aware break reminders.", "Coffee", healthy_breaks, 3),
        ("task_crusher", "Task Finisher", "Mark 5 planned study tasks as done.", "CheckCircle2", done_tasks, 5),
        ("five_hours", "5-Hour Milestone", "Accumulate 300 minutes of focused study.", "Clock", total_focus_mins, 300),
        ("study_squad", "Study Squad", "Join or create a cooperative study challenge.", "Users", challenges_joined, 1),
    ]

    unlocked_ids: list[str] = []
    badges: list[BadgeInfo] = []
    for bid, title, desc, icon, progress, target in badge_defs:
        unlocked = progress >= target
        if unlocked:
            unlocked_ids.append(bid)
        badges.append(
            BadgeInfo(
                id=bid,
                title=title,
                description=desc,
                icon=icon,
                unlocked=unlocked,
                progress=min(progress, target),
                target=target,
            )
        )

    profile.badges_unlocked_json = json.dumps(unlocked_ids)
    return badges


def build_gamification_response(db: Session, user: User) -> GamificationResponse:
    profile = user.gamification
    if not profile:
        profile = GamificationProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    level, xp_in_level, xp_for_next = compute_level(profile.total_xp)
    profile.level = level
    badges = evaluate_badges(db, user, profile)
    db.commit()

    rest_per_week = user.preferences.rest_days_per_week if user.preferences else 2
    return GamificationResponse(
        total_xp=profile.total_xp,
        level=level,
        xp_for_next_level=xp_for_next,
        xp_in_current_level=xp_in_level,
        current_streak=profile.current_streak,
        longest_streak=profile.longest_streak,
        rest_days_remaining=profile.rest_days_remaining,
        rest_days_per_week=rest_per_week,
        last_study_date=profile.last_study_date,
        badges=badges,
    )


def apply_session_gamification(db: Session, user: User, session: FocusSession) -> None:
    profile = user.gamification
    if not profile:
        profile = GamificationProfile(user_id=user.id)
        db.add(profile)

    profile.total_xp += session.xp_earned
    level, _, _ = compute_level(profile.total_xp)
    profile.level = level

    rest_per_week = user.preferences.rest_days_per_week if user.preferences else 2
    update_streak_with_rest_days(profile, date.today(), rest_per_week)

    # Also contribute focus minutes to all active cooperative study challenges user joined
    memberships = db.query(ChallengeMember).filter(ChallengeMember.user_id == user.id).all()
    for m in memberships:
        m.contributed_minutes += session.actual_minutes
        if m.challenge:
            m.challenge.current_minutes += session.actual_minutes

    evaluate_badges(db, user, profile)
    db.commit()
