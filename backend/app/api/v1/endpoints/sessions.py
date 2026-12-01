from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.planner import StudyTask
from app.models.session import FocusSession
from app.models.user import User
from app.schemas.session import AnalyticsSummaryResponse, DailyStatItem, SessionCompleteRequest, SessionResponse
from app.services.gamification_service import (
    apply_session_gamification,
    compute_attention_score,
    compute_session_xp,
)

router = APIRouter(prefix="/sessions", tags=["Focus Sessions & Analytics"])


def _serialize_session(s: FocusSession) -> SessionResponse:
    return SessionResponse(
        id=s.id,
        task_id=s.task_id,
        task_title=s.task.title if s.task else None,
        mode=s.mode,
        planned_minutes=s.planned_minutes,
        actual_minutes=s.actual_minutes,
        break_minutes=s.break_minutes,
        tab_switches=s.tab_switches,
        idle_events=s.idle_events,
        typing_drift_events=s.typing_drift_events,
        break_prompts_shown=s.break_prompts_shown,
        break_prompts_accepted=s.break_prompts_accepted,
        break_prompts_snoozed=s.break_prompts_snoozed,
        attention_score=s.attention_score,
        xp_earned=s.xp_earned,
        notes=s.notes,
        started_at=s.started_at,
        ended_at=s.ended_at,
    )


@router.post("/complete", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
def complete_session(
    payload: SessionCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SessionResponse:
    score = compute_attention_score(
        actual_minutes=payload.actual_minutes,
        tab_switches=payload.tab_switches,
        idle_events=payload.idle_events,
        typing_drift_events=payload.typing_drift_events,
        break_prompts_accepted=payload.break_prompts_accepted,
    )
    xp = compute_session_xp(payload.actual_minutes, payload.break_minutes, score)

    now = datetime.now(timezone.utc)
    started = now - timedelta(minutes=payload.actual_minutes + payload.break_minutes)

    session = FocusSession(
        user_id=current_user.id,
        task_id=payload.task_id,
        mode=payload.mode,
        planned_minutes=payload.planned_minutes,
        actual_minutes=payload.actual_minutes,
        break_minutes=payload.break_minutes,
        tab_switches=payload.tab_switches,
        idle_events=payload.idle_events,
        typing_drift_events=payload.typing_drift_events,
        break_prompts_shown=payload.break_prompts_shown,
        break_prompts_accepted=payload.break_prompts_accepted,
        break_prompts_snoozed=payload.break_prompts_snoozed,
        attention_score=score,
        xp_earned=xp,
        notes=payload.notes.strip(),
        started_at=started,
        ended_at=now,
    )
    db.add(session)

    if payload.task_id:
        task = db.query(StudyTask).filter(StudyTask.id == payload.task_id, StudyTask.user_id == current_user.id).first()
        if task:
            task.completed_blocks += 1
            if task.status == "todo":
                task.status = "in_progress"

    db.commit()
    db.refresh(session)

    apply_session_gamification(db, current_user, session)
    db.refresh(session)
    return _serialize_session(session)


@router.get("/analytics", response_model=AnalyticsSummaryResponse)
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalyticsSummaryResponse:
    sessions = (
        db.query(FocusSession)
        .filter(FocusSession.user_id == current_user.id)
        .order_by(FocusSession.started_at.desc())
        .all()
    )

    today = date.today()
    daily_map: dict[str, list[FocusSession]] = {}
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        daily_map[d.isoformat()] = []

    for s in sessions:
        day_str = s.started_at.date().isoformat()
        if day_str in daily_map:
            daily_map[day_str].append(s)

    daily_breakdown: list[DailyStatItem] = []
    week_focus_minutes = 0
    for day_str, day_sessions in daily_map.items():
        d_obj = date.fromisoformat(day_str)
        focus_mins = sum(x.actual_minutes for x in day_sessions)
        brk_mins = sum(x.break_minutes for x in day_sessions)
        avg_att = int(round(sum(x.attention_score for x in day_sessions) / len(day_sessions))) if day_sessions else 0
        week_focus_minutes += focus_mins
        daily_breakdown.append(
            DailyStatItem(
                date=day_str,
                label=d_obj.strftime("%a"),
                focus_minutes=focus_mins,
                break_minutes=brk_mins,
                sessions_count=len(day_sessions),
                avg_attention_score=avg_att,
            )
        )

    today_sessions = daily_map.get(today.isoformat(), [])
    today_focus_minutes = sum(x.actual_minutes for x in today_sessions)
    avg_attention = int(round(sum(s.attention_score for s in sessions) / len(sessions))) if sessions else 100
    daily_goal = current_user.preferences.daily_goal_minutes if current_user.preferences else 120

    return AnalyticsSummaryResponse(
        today_focus_minutes=today_focus_minutes,
        daily_goal_minutes=daily_goal,
        week_focus_minutes=week_focus_minutes,
        total_sessions=len(sessions),
        avg_attention_score=avg_attention,
        total_breaks_taken=sum(s.break_prompts_accepted for s in sessions),
        total_tab_switches=sum(s.tab_switches for s in sessions),
        total_idle_events=sum(s.idle_events for s in sessions),
        total_typing_drift_events=sum(s.typing_drift_events for s in sessions),
        daily_breakdown=daily_breakdown,
        recent_sessions=[_serialize_session(s) for s in sessions[:12]],
    )
