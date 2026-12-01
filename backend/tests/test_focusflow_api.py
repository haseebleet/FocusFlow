import os
import tempfile

# Use an isolated temporary SQLite DB for tests before importing app
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"


def test_register_and_privacy_defaults():
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "student1@focusflow.edu",
            "full_name": "Ayesha Test",
            "password": "StrongPassword123",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["access_token"]
    prefs = data["user"]["preferences"]
    # Project #4 rule: webcam must be OFF by default
    assert prefs["detect_webcam_opt_in"] is False
    assert prefs["reminder_tone"] == "gentle"
    assert prefs["minimalist_mode"] is False


def test_duplicate_email_rejected():
    res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "student1@focusflow.edu",
            "full_name": "Duplicate User",
            "password": "StrongPassword123",
        },
    )
    assert res.status_code == 409


def test_demo_account_and_full_study_flow():
    demo = client.post("/api/v1/auth/demo")
    assert demo.status_code == 200
    token = demo.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Update preferences (customize tone + minimalist mode)
    pref_res = client.patch(
        "/api/v1/auth/preferences",
        headers=headers,
        json={"reminder_tone": "coach", "reminder_sensitivity": "proactive", "minimalist_mode": True},
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["reminder_tone"] == "coach"
    assert pref_res.json()["minimalist_mode"] is True

    # Reset minimalist_mode back to false for demo cleanliness
    client.patch("/api/v1/auth/preferences", headers=headers, json={"minimalist_mode": False})

    # 2. Create course & study task with subtasks
    course_res = client.post(
        "/api/v1/planner/courses",
        headers=headers,
        json={"name": "Software Quality Engineering", "code": "SE-405", "color": "#2563EB"},
    )
    assert course_res.status_code == 201
    course_id = course_res.json()["id"]

    task_res = client.post(
        "/api/v1/planner/tasks",
        headers=headers,
        json={
            "title": "Prepare SQE Midterm Past Papers",
            "description": "Solve 2 papers in calm blocks",
            "course_id": course_id,
            "priority": "high",
            "estimated_blocks": 2,
            "scheduled_for_today": True,
            "subtasks": [{"id": "s1", "title": "Paper 2024", "done": False}],
        },
    )
    assert task_res.status_code == 201
    task_id = task_res.json()["id"]

    # 3. Complete a focus session with attention signals
    sess_res = client.post(
        "/api/v1/sessions/complete",
        headers=headers,
        json={
            "task_id": task_id,
            "mode": "adaptive",
            "planned_minutes": 35,
            "actual_minutes": 35,
            "break_minutes": 5,
            "tab_switches": 1,
            "idle_events": 0,
            "typing_drift_events": 0,
            "break_prompts_shown": 1,
            "break_prompts_accepted": 1,
            "break_prompts_snoozed": 0,
            "notes": "Completed Paper 2024 smoothly.",
        },
    )
    assert sess_res.status_code == 201
    sess = sess_res.json()
    assert sess["attention_score"] >= 90
    assert sess["xp_earned"] > 0

    # 4. Verify analytics summary updated
    analytics = client.get("/api/v1/sessions/analytics", headers=headers)
    assert analytics.status_code == 200
    a_data = analytics.json()
    assert a_data["today_focus_minutes"] >= 35
    assert len(a_data["daily_breakdown"]) == 7

    # 5. Verify gamification profile & cooperative challenges
    gam = client.get("/api/v1/gamification/profile", headers=headers)
    assert gam.status_code == 200
    assert gam.json()["current_streak"] >= 5
    assert len(gam.json()["badges"]) == 6

    ch_create = client.post(
        "/api/v1/gamification/challenges",
        headers=headers,
        json={"title": "Weekend Thesis Sprint", "description": "Calm 3-hour group goal", "target_minutes": 180, "days_duration": 3},
    )
    assert ch_create.status_code == 201
    assert ch_create.json()["invite_code"]

    # 6. Mark task done and clean up created test task/course
    upd = client.patch(f"/api/v1/planner/tasks/{task_id}", headers=headers, json={"status": "done"})
    assert upd.status_code == 200
    assert upd.json()["status"] == "done"

    del_t = client.delete(f"/api/v1/planner/tasks/{task_id}", headers=headers)
    assert del_t.status_code == 204
    del_c = client.delete(f"/api/v1/planner/courses/{course_id}", headers=headers)
    assert del_c.status_code == 204
