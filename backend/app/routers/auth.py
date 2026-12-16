import json
import logging
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.user import UserCreate, UserRead
from app.models.user import User
from app.repositories.user_repo import get_user_by_email, create_user
from app.services.auth_service import verify_password, get_password_hash, create_access_token
from app.services.activity import log_user_activity
from app.metrics import registered_users
from app.dependencies import get_db, get_current_user

router = APIRouter()
logger = logging.getLogger(__name__)


def _log_login_event(outcome: str, email: str) -> None:
    logger.log(
        logging.INFO if outcome == "success" else logging.WARNING,
        "auth_login %s",
        json.dumps({"outcome": outcome, "email": email}, separators=(",", ":")),
    )


@router.post("/register", response_model=UserRead)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await get_user_by_email(db, user_in.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = User(email=user_in.email, name=user_in.name, hashed_pw=get_password_hash(user_in.password))
    saved = await create_user(db, user)
    registered_users.inc()
    log_user_activity("user_registered", user=saved)
    return saved


@router.post("/token")
async def token(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    user = await get_user_by_email(db, form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_pw):
        _log_login_event("failure", form_data.username)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    access_token_expires = timedelta(minutes=60)
    access_token = create_access_token({"sub": str(user.email)}, expires_delta=access_token_expires)
    _log_login_event("success", user.email)
    log_user_activity("login_success", user=user, outcome="success")
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserRead)
async def me(current_user: User = Depends(get_current_user)):
    return current_user
