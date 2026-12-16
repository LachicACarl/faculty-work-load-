"""Local OFWAS session authentication."""
from datetime import datetime, timedelta
import hashlib
import hmac
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import (
    VerifyMismatchError,
    VerificationError,
    InvalidHashError,
)
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from backend_api.core.database import get_db
from backend_api.models import User, UserSession

router = APIRouter()
password_hasher = PasswordHasher()

SESSION_COOKIE = "ofwas_session"
CSRF_COOKIE = "ofwas_csrf"
SESSION_HOURS = 12


class LoginRequest(BaseModel):
    identity: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=1024)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def set_auth_cookies(response: Response, session_token: str, csrf_token: str):
    secure = False  # Local HTTP development only. Production remains blocked.
    response.set_cookie(
        SESSION_COOKIE,
        session_token,
        max_age=SESSION_HOURS * 3600,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
    )
    response.set_cookie(
        CSRF_COOKIE,
        csrf_token,
        max_age=SESSION_HOURS * 3600,
        httponly=False,
        secure=secure,
        samesite="lax",
        path="/",
    )


def clear_auth_cookies(response: Response):
    response.delete_cookie(SESSION_COOKIE, path="/", httponly=True, samesite="lax")
    response.delete_cookie(CSRF_COOKIE, path="/", httponly=False, samesite="lax")


def get_current_auth(
    request: Request,
    db: Session = Depends(get_db),
):
    raw_token = request.cookies.get(SESSION_COOKIE)
    if not raw_token:
        raise HTTPException(status_code=401, detail="Authentication required.")

    session = db.query(UserSession).filter(
        UserSession.token_hash == digest(raw_token),
        UserSession.revoked_at.is_(None),
        UserSession.expires_at > datetime.utcnow(),
    ).first()

    if not session:
        raise HTTPException(status_code=401, detail="Session expired or invalid.")

    user = db.query(User).filter(User.id == session.user_id).first()
    if not user or not user.active:
        raise HTTPException(status_code=401, detail="Authentication required.")

    return user, session


def require_csrf(request: Request, session: UserSession):
    cookie_token = request.cookies.get(CSRF_COOKIE)
    header_token = request.headers.get("X-CSRF-Token")

    if not cookie_token or not header_token:
        raise HTTPException(status_code=403, detail="CSRF validation failed.")

    if not hmac.compare_digest(cookie_token, header_token):
        raise HTTPException(status_code=403, detail="CSRF validation failed.")

    if not hmac.compare_digest(digest(cookie_token), session.csrf_token_hash):
        raise HTTPException(status_code=403, detail="CSRF validation failed.")


def require_admin(request: Request, auth=Depends(get_current_auth)):
    user, session = auth
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required.")

    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        require_csrf(request, session)

    return user


@router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    identity = payload.identity.strip().lower()

    user = db.query(User).filter(
        or_(
            func.lower(User.username) == identity,
            func.lower(User.email) == identity,
        )
    ).first()

    valid_password = False
    if user and user.active:
        try:
            valid_password = password_hasher.verify(
                user.hashed_password,
                payload.password,
            )
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            valid_password = False

    if not valid_password:
        raise HTTPException(status_code=401, detail="Invalid username/email or password.")

    session_token = secrets.token_urlsafe(48)
    csrf_token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=SESSION_HOURS)

    db_session = UserSession(
        user_id=user.id,
        token_hash=digest(session_token),
        csrf_token_hash=digest(csrf_token),
        expires_at=expires_at,
    )
    db.add(db_session)
    db.commit()

    set_auth_cookies(response, session_token, csrf_token)

    return {
        "authenticated": True,
        "csrf_token": csrf_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        },
    }


@router.get("/me")
def me(request: Request, auth=Depends(get_current_auth)):
    user, session = auth
    csrf_token = request.cookies.get(CSRF_COOKIE) if request else None

    if not csrf_token or not hmac.compare_digest(
        digest(csrf_token), session.csrf_token_hash
    ):
        raise HTTPException(status_code=403, detail="CSRF token unavailable.")

    return {
        "authenticated": True,
        "csrf_token": csrf_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        },
    }


@router.post("/logout")
def logout(
    response: Response,
    request: Request,
    auth=Depends(get_current_auth),
    db: Session = Depends(get_db),
):
    _user, session = auth
    require_csrf(request, session)

    session.revoked_at = datetime.utcnow()
    db.commit()
    clear_auth_cookies(response)

    return {"authenticated": False, "message": "Logged out."}
