import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import AppException
from app.models.planner import Course, StudyTask
from app.models.user import User
from app.schemas.planner import CourseCreate, CourseResponse, SubtaskItem, TaskCreate, TaskResponse, TaskUpdate

router = APIRouter(prefix="/planner", tags=["Study Planner"])


def _serialize_task(task: StudyTask) -> TaskResponse:
    try:
        subtasks_raw = json.loads(task.subtasks_json or "[]")
        subtasks = [SubtaskItem(**item) for item in subtasks_raw]
    except Exception:
        subtasks = []
    return TaskResponse(
        id=task.id,
        course_id=task.course_id,
        course_name=task.course.name if task.course else None,
        course_color=task.course.color if task.course else None,
        title=task.title,
        description=task.description,
        due_date=task.due_date,
        priority=task.priority,
        status=task.status,
        estimated_blocks=task.estimated_blocks,
        completed_blocks=task.completed_blocks,
        scheduled_for_today=task.scheduled_for_today,
        subtasks=subtasks,
        created_at=task.created_at,
        completed_at=task.completed_at,
    )


@router.get("/courses", response_model=list[CourseResponse])
def list_courses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CourseResponse]:
    courses = db.query(Course).filter(Course.user_id == current_user.id).order_by(Course.created_at.asc()).all()
    return [CourseResponse.model_validate(c) for c in courses]


@router.post("/courses", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CourseResponse:
    course = Course(
        user_id=current_user.id,
        name=payload.name.strip(),
        code=payload.code.strip().upper(),
        color=payload.color.strip(),
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return CourseResponse.model_validate(course)


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    course_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    course = db.query(Course).filter(Course.id == course_id, Course.user_id == current_user.id).first()
    if not course:
        raise AppException("Course not found.", status_code=status.HTTP_404_NOT_FOUND, code="COURSE_NOT_FOUND")
    db.delete(course)
    db.commit()


@router.get("/tasks", response_model=list[TaskResponse])
def list_tasks(
    course_id: str | None = None,
    status_filter: str | None = None,
    today_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TaskResponse]:
    q = db.query(StudyTask).filter(StudyTask.user_id == current_user.id)
    if course_id:
        q = q.filter(StudyTask.course_id == course_id)
    if status_filter:
        q = q.filter(StudyTask.status == status_filter)
    if today_only:
        q = q.filter(StudyTask.scheduled_for_today.is_(True))
    tasks = q.order_by(StudyTask.scheduled_for_today.desc(), StudyTask.created_at.desc()).all()
    return [_serialize_task(t) for t in tasks]


@router.post("/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskResponse:
    if payload.course_id:
        course = db.query(Course).filter(Course.id == payload.course_id, Course.user_id == current_user.id).first()
        if not course:
            raise AppException("Selected course not found.", status_code=status.HTTP_404_NOT_FOUND, code="COURSE_NOT_FOUND")

    task = StudyTask(
        user_id=current_user.id,
        course_id=payload.course_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        due_date=payload.due_date,
        priority=payload.priority,
        estimated_blocks=payload.estimated_blocks,
        scheduled_for_today=payload.scheduled_for_today,
        subtasks_json=json.dumps([s.model_dump() for s in payload.subtasks]),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _serialize_task(task)


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = db.query(StudyTask).filter(StudyTask.id == task_id, StudyTask.user_id == current_user.id).first()
    if not task:
        raise AppException("Study task not found.", status_code=status.HTTP_404_NOT_FOUND, code="TASK_NOT_FOUND")

    updates = payload.model_dump(exclude_unset=True)
    if "subtasks" in updates and updates["subtasks"] is not None:
        task.subtasks_json = json.dumps(updates.pop("subtasks"))

    if "status" in updates:
        if updates["status"] == "done" and task.status != "done":
            task.completed_at = datetime.now(timezone.utc)
        elif updates["status"] != "done":
            task.completed_at = None

    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return _serialize_task(task)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    task = db.query(StudyTask).filter(StudyTask.id == task_id, StudyTask.user_id == current_user.id).first()
    if not task:
        raise AppException("Study task not found.", status_code=status.HTTP_404_NOT_FOUND, code="TASK_NOT_FOUND")
    db.delete(task)
    db.commit()
