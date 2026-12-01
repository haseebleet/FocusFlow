from datetime import datetime

from pydantic import BaseModel, Field


class BadgeInfo(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    unlocked: bool
    progress: int
    target: int


class GamificationResponse(BaseModel):
    total_xp: int
    level: int
    xp_for_next_level: int
    xp_in_current_level: int
    current_streak: int
    longest_streak: int
    rest_days_remaining: int
    rest_days_per_week: int
    last_study_date: str | None
    badges: list[BadgeInfo]


class ChallengeCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=140)
    description: str = Field(default="", max_length=500)
    target_minutes: int = Field(default=300, ge=30, le=10000)
    days_duration: int = Field(default=7, ge=1, le=30)


class ChallengeJoinRequest(BaseModel):
    invite_code: str = Field(..., min_length=4, max_length=16)


class ChallengeMemberResponse(BaseModel):
    user_id: str
    display_name: str
    contributed_minutes: int


class ChallengeResponse(BaseModel):
    id: str
    title: str
    description: str
    invite_code: str
    target_minutes: int
    current_minutes: int
    progress_percent: int
    start_date: str
    end_date: str
    members: list[ChallengeMemberResponse]
    created_at: datetime
