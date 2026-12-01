from datetime import datetime

from pydantic import BaseModel, Field


class SubtaskItem(BaseModel):
    id: str
    title: str
    done: bool = False


class CourseCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    code: str = Field(..., min_length=2, max_length=20)
    color: str = Field(default="#4F46E5", max_length=16)


class CourseResponse(BaseModel):
    id: str
    name: str
    code: str
    color: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=1000)
    course_id: str | None = None
    due_date: str | None = None
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")
    estimated_blocks: int = Field(default=2, ge=1, le=20)
    scheduled_for_today: bool = True
    subtasks: list[SubtaskItem] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    course_id: str | None = None
    due_date: str | None = None
    priority: str | None = Field(default=None, pattern="^(low|medium|high)$")
    status: str | None = Field(default=None, pattern="^(todo|in_progress|done)$")
    estimated_blocks: int | None = Field(default=None, ge=1, le=20)
    completed_blocks: int | None = Field(default=None, ge=0, le=50)
    scheduled_for_today: bool | None = None
    subtasks: list[SubtaskItem] | None = None


class TaskResponse(BaseModel):
    id: str
    course_id: str | None
    course_name: str | None = None
    course_color: str | None = None
    title: str
    description: str
    due_date: str | None
    priority: str
    status: str
    estimated_blocks: int
    completed_blocks: int
    scheduled_for_today: bool
    subtasks: list[SubtaskItem]
    created_at: datetime
    completed_at: datetime | None
