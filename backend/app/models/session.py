import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class FocusSession(Base):
    __tablename__ = "focus_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    task_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("study_tasks.id", ondelete="SET NULL"), nullable=True)

    mode: Mapped[str] = mapped_column(String(24), default="adaptive", nullable=False)  # adaptive | flow | manual
    planned_minutes: Mapped[int] = mapped_column(Integer, default=35, nullable=False)
    actual_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    break_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Attention signal telemetry (counts only — privacy safe)
    tab_switches: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    idle_events: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    typing_drift_events: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    break_prompts_shown: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    break_prompts_accepted: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    break_prompts_snoozed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    attention_score: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)

    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="sessions")
    task: Mapped["StudyTask | None"] = relationship(back_populates="sessions")
