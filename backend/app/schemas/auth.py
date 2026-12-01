from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserPreferencesResponse(BaseModel):
    default_focus_minutes: int
    default_break_minutes: int
    reminder_tone: str
    reminder_sensitivity: str
    detect_tab_switch: bool
    detect_idle: bool
    detect_typing_rhythm: bool
    detect_webcam_opt_in: bool
    manual_timer_only: bool
    minimalist_mode: bool
    daily_goal_minutes: int
    rest_days_per_week: int
    personal_motivation_goal: str

    model_config = {"from_attributes": True}


class UserPreferencesUpdate(BaseModel):
    default_focus_minutes: int | None = Field(default=None, ge=5, le=120)
    default_break_minutes: int | None = Field(default=None, ge=1, le=30)
    reminder_tone: str | None = Field(default=None, pattern="^(gentle|coach|minimal)$")
    reminder_sensitivity: str | None = Field(default=None, pattern="^(relaxed|balanced|proactive)$")
    detect_tab_switch: bool | None = None
    detect_idle: bool | None = None
    detect_typing_rhythm: bool | None = None
    detect_webcam_opt_in: bool | None = None
    manual_timer_only: bool | None = None
    minimalist_mode: bool | None = None
    daily_goal_minutes: int | None = Field(default=None, ge=15, le=600)
    rest_days_per_week: int | None = Field(default=None, ge=0, le=3)
    personal_motivation_goal: str | None = Field(default=None, max_length=300)


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    created_at: datetime
    preferences: UserPreferencesResponse

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse
