from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import secrets

from app.core.database import get_db
from app.core.auth_utils import verify_password, hash_password
from app.models.user import User, UserSession
from pydantic import BaseModel, Field

router = APIRouter()


# =========================
# REQUEST / RESPONSE MODELS
# =========================

class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    username: str
    role: str


class SignupRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=100)


class SignupResponse(BaseModel):
    message: str
    username: str


# =========================
# CURRENT USER
# =========================

def get_current_user(
    authorization: str = Header(None),
    db: Session = Depends(get_db)
) -> User:

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.split(" ")[1]

    session = db.query(UserSession).filter(
        UserSession.token == token
    ).first()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if session.expires_at < datetime.utcnow():

        db.delete(session)
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return session.user


# =========================
# SIGN UP
# =========================

@router.post("/signup", response_model=SignupResponse)
def signup(
    payload: SignupRequest,
    db: Session = Depends(get_db)
):

    username = payload.username.strip().lower()

    # Check username already exists
    existing_user = db.query(User).filter(
        User.username == username
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username already exists. Please choose another username."
        )

    # Create new user
    new_user = User(
        username=username,
        password_hash=hash_password(payload.password),
        role="user"
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Account created successfully.",
        "username": new_user.username
    }


# =========================
# LOGIN
# =========================

@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db)
):

    username = payload.username.strip().lower()

    user = db.query(User).filter(
        User.username == username
    ).first()

    if not user or not verify_password(
        payload.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    # Create session token
    token = secrets.token_hex(32)

    expires_at = datetime.utcnow() + timedelta(days=7)

    session = UserSession(
        token=token,
        user_id=user.id,
        expires_at=expires_at
    )

    db.add(session)
    db.commit()

    return {
        "token": token,
        "username": user.username,
        "role": user.role
    }


# =========================
# LOGOUT
# =========================

@router.post("/logout")
def logout(
    authorization: str = Header(None),
    db: Session = Depends(get_db)
):

    if authorization and authorization.startswith("Bearer "):

        token = authorization.split(" ")[1]

        session = db.query(UserSession).filter(
            UserSession.token == token
        ).first()

        if session:
            db.delete(session)
            db.commit()

    return {
        "status": "success",
        "message": "Successfully logged out"
    }