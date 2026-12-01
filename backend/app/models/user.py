import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="student", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    preferences: Mapped["UserPreferences"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    gamification: Mapped["GamificationProfile"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    courses: Mapped[list["Course"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    tasks: Mapped[list["StudyTask"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    sessions: Mapped[list["FocusSession"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class UserPreferences(Base):
    __tablename__ = "user_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    # Adaptive focus & break defaults
    default_focus_minutes: Mapped[int] = mapped_column(Integer, default=35, nullable=False)
    default_break_minutes: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    reminder_tone: Mapped[str] = mapped_column(String(24), default="gentle", nullable=False)  # gentle | coach | minimal
    reminder_sensitivity: Mapped[str] = mapped_column(String(24), default="balanced", nullable=False)  # relaxed | balanced | proactive

    # Privacy-first attention signals (camera OFF by default per Project #4)
    detect_tab_switch: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    detect_idle: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    detect_typing_rhythm: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    detect_webcam_opt_in: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    manual_timer_only: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Anti-clutter & personal motivation (from Survey Q12, Q13, Q15)
    minimalist_mode: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    daily_goal_minutes: Mapped[int] = mapped_column(Integer, default=120, nullable=False)
    rest_days_per_week: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    personal_motivation_goal: Mapped[str] = mapped_column(
        Text, default="Stay steady on my thesis and exam revision without burning out.", nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="preferences")
