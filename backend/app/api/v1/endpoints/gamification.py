import secrets
from datetime import date, timedelta

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import AppException
from app.models.gamification import ChallengeMember, StudyChallenge
from app.models.user import User
from app.schemas.gamification import (
    ChallengeCreate,
    ChallengeJoinRequest,
    ChallengeMemberResponse,
    ChallengeResponse,
    GamificationResponse,
)
from app.services.gamification_service import build_gamification_response

router = APIRouter(prefix="/gamification", tags=["Gamification & Study Challenges"])


def _serialize_challenge(c: StudyChallenge) -> ChallengeResponse:
    pct = min(100, int(round((c.current_minutes / c.target_minutes) * 100))) if c.target_minutes > 0 else 0
    return ChallengeResponse(
        id=c.id,
        title=c.title,
        description=c.description,
        invite_code=c.invite_code,
        target_minutes=c.target_minutes,
        current_minutes=c.current_minutes,
        progress_percent=pct,
        start_date=c.start_date,
        end_date=c.end_date,
        members=[
            ChallengeMemberResponse(
                user_id=m.user_id,
                display_name=m.display_name,
                contributed_minutes=m.contributed_minutes,
            )
            for m in c.members
        ],
        created_at=c.created_at,
    )


@router.get("/profile", response_model=GamificationResponse)
def get_gamification_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GamificationResponse:
    return build_gamification_response(db, current_user)


@router.get("/challenges", response_model=list[ChallengeResponse])
def list_challenges(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChallengeResponse]:
    memberships = db.query(ChallengeMember).filter(ChallengeMember.user_id == current_user.id).all()
    challenge_ids = [m.challenge_id for m in memberships]
    if not challenge_ids:
        return []
    challenges = (
        db.query(StudyChallenge)
        .filter(StudyChallenge.id.in_(challenge_ids))
        .order_by(StudyChallenge.created_at.desc())
        .all()
    )
    return [_serialize_challenge(c) for c in challenges]


@router.post("/challenges", response_model=ChallengeResponse, status_code=status.HTTP_201_CREATED)
def create_challenge(
    payload: ChallengeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChallengeResponse:
    today = date.today()
    invite_code = secrets.token_hex(3).upper()
    challenge = StudyChallenge(
        creator_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        invite_code=invite_code,
        target_minutes=payload.target_minutes,
        current_minutes=0,
        start_date=today.isoformat(),
        end_date=(today + timedelta(days=payload.days_duration)).isoformat(),
    )
    db.add(challenge)
    db.flush()

    member = ChallengeMember(
        challenge_id=challenge.id,
        user_id=current_user.id,
        display_name=current_user.full_name,
        contributed_minutes=0,
    )
    db.add(member)
    db.commit()
    db.refresh(challenge)
    return _serialize_challenge(challenge)


@router.post("/challenges/join", response_model=ChallengeResponse)
def join_challenge(
    payload: ChallengeJoinRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChallengeResponse:
    code = payload.invite_code.strip().upper()
    challenge = db.query(StudyChallenge).filter(StudyChallenge.invite_code == code).first()
    if not challenge:
        raise AppException(
            message="No study challenge found with that invite code.",
            status_code=status.HTTP_404_NOT_FOUND,
            code="CHALLENGE_NOT_FOUND",
        )

    existing = (
        db.query(ChallengeMember)
        .filter(ChallengeMember.challenge_id == challenge.id, ChallengeMember.user_id == current_user.id)
        .first()
    )
    if not existing:
        db.add(
            ChallengeMember(
                challenge_id=challenge.id,
                user_id=current_user.id,
                display_name=current_user.full_name,
                contributed_minutes=0,
            )
        )
        db.commit()
        db.refresh(challenge)

    return _serialize_challenge(challenge)
