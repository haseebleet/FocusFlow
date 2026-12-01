import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    code: Mapped[str] = mapped_column(String(20), nullable=False)
    color: Mapped[str] = mapped_column(String(16), default="#4F46E5", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="courses")
    tasks: Mapped[list["StudyTask"]] = relationship(back_populates="course", cascade="all, delete-orphan")


class StudyTask(Base):
    __tablename__ = "study_tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    course_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    due_date: Mapped[str | None] = mapped_column(String(32), nullable=True)  # ISO date YYYY-MM-DD
    priority: Mapped[str] = mapped_column(String(16), default="medium", nullable=False)  # low | medium | high
    status: Mapped[str] = mapped_column(String(24), default="todo", nullable=False)  # todo | in_progress | done
    estimated_blocks: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    completed_blocks: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    scheduled_for_today: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    subtasks_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship(back_populates="tasks")
    course: Mapped["Course | None"] = relationship(back_populates="tasks")
    sessions: Mapped[list["FocusSession"]] = relationship(back_populates="task")
