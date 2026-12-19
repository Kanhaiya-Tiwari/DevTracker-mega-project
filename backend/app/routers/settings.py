from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional
from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.reward_claim import RewardClaim
from app.models.skill import Skill
from app.services.gamification import level_from_xp

router = APIRouter()

REWARD_XP = {
    "daily-login": 10,
    "goal-complete": 50,
    "7-day-streak": 100,
    "30-day-streak": 500,
    "first-skill": 200,
}


class RewardClaimRequest(BaseModel):
    reward_id: str


class SettingsUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    github_url: Optional[str] = None
    avatar_url: Optional[str] = None
    is_public: Optional[bool] = None


@router.get("/")
async def get_settings(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "name": current_user.name,
        "email": current_user.email,
        "bio": current_user.bio or "",
        "location": current_user.location or "",
        "github_url": current_user.github_url or "",
        "avatar_url": current_user.avatar_url or "",
        "is_public": current_user.is_public if current_user.is_public is not None else True,
        "xp": current_user.xp,
        "level": current_user.level,
        "streak": current_user.streak,
        "longest_streak": current_user.longest_streak,
        "created_at": str(current_user.created_at),
    }


@router.put("/")
async def update_settings(
    body: SettingsUpdate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    for key, val in body.model_dump(exclude_none=True).items():
        setattr(current_user, key, val)
    await db.commit()
    await db.refresh(current_user)
    return {"success": True, "message": "Settings updated successfully"}


@router.get("/rewards")
async def get_reward_claims(
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(RewardClaim.reward_id).where(RewardClaim.user_id == current_user.id))
    return {"claimed": [row[0] for row in result.all()], "xp": current_user.xp or 0, "level": current_user.level or 1}


@router.post("/rewards/claim")
async def claim_reward(
    body: RewardClaimRequest,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    reward_id = body.reward_id
    if reward_id not in REWARD_XP:
        raise HTTPException(status_code=400, detail="Unknown reward")

    existing = await db.scalar(
        select(RewardClaim.id).where(RewardClaim.user_id == current_user.id, RewardClaim.reward_id == reward_id)
    )
    if existing:
        raise HTTPException(status_code=409, detail="Reward already collected")

    eligible = {
        "daily-login": True,
        "goal-complete": (current_user.streak or 0) > 0,
        "7-day-streak": (current_user.streak or 0) >= 7,
        "30-day-streak": (current_user.streak or 0) >= 30,
        "first-skill": (await db.scalar(select(func.count()).select_from(Skill).where(Skill.user_id == current_user.id)) or 0) > 0,
    }
    if not eligible[reward_id]:
        raise HTTPException(status_code=400, detail="Reward is not unlocked")

    db.add(RewardClaim(user_id=current_user.id, reward_id=reward_id))
    current_user.xp = (current_user.xp or 0) + REWARD_XP[reward_id]
    current_user.level = level_from_xp(current_user.xp)
    await db.commit()
    await db.refresh(current_user)
    return {"success": True, "reward_id": reward_id, "xp": current_user.xp, "level": current_user.level}
