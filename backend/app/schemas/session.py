from datetime import datetime

from pydantic import BaseModel, Field


class SessionCompleteRequest(BaseModel):
    task_id: str | None = None
    mode: str = Field(default="adaptive", pattern="^(adaptive|flow|manual)$")
    planned_minutes: int = Field(default=35, ge=1, le=240)
    actual_minutes: int = Field(..., ge=1, le=300)
    break_minutes: int = Field(default=0, ge=0, le=60)
    tab_switches: int = Field(default=0, ge=0)
    idle_events: int = Field(default=0, ge=0)
    typing_drift_events: int = Field(default=0, ge=0)
    break_prompts_shown: int = Field(default=0, ge=0)
    break_prompts_accepted: int = Field(default=0, ge=0)
    break_prompts_snoozed: int = Field(default=0, ge=0)
    notes: str = Field(default="", max_length=1000)


class SessionResponse(BaseModel):
    id: str
    task_id: str | None
    task_title: str | None = None
    mode: str
    planned_minutes: int
    actual_minutes: int
    break_minutes: int
    tab_switches: int
    idle_events: int
    typing_drift_events: int
    break_prompts_shown: int
    break_prompts_accepted: int
    break_prompts_snoozed: int
    attention_score: int
    xp_earned: int
    notes: str
    started_at: datetime
    ended_at: datetime | None


class DailyStatItem(BaseModel):
    date: str
    label: str
    focus_minutes: int
    break_minutes: int
    sessions_count: int
    avg_attention_score: int


class AnalyticsSummaryResponse(BaseModel):
    today_focus_minutes: int
    daily_goal_minutes: int
    week_focus_minutes: int
    total_sessions: int
    avg_attention_score: int
    total_breaks_taken: int
    total_tab_switches: int
    total_idle_events: int
    total_typing_drift_events: int
    daily_breakdown: list[DailyStatItem]
    recent_sessions: list[SessionResponse]
