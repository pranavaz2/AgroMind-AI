import hashlib
from datetime import datetime, timedelta

import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db

settings = get_settings()

_bearer = HTTPBearer(auto_error=True)


def _prehash(plain: str) -> bytes:
    """
    SHA-256 prehash the password before bcrypt to safely support passwords
    longer than bcrypt's 72-byte limit without silently truncating them.
    Returns a hex digest (64 ASCII chars) which is well within the limit.
    """
    return hashlib.sha256(plain.encode("utf-8")).hexdigest().encode("utf-8")


def hash_password(plain: str) -> str:
    hashed = bcrypt.hashpw(_prehash(plain), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """
    Verify a password against its stored hash.
    Tries the current format (SHA-256 prehash + bcrypt) first.
    Falls back to the legacy format (plain bcrypt via passlib) for
    existing accounts created before the migration.
    """
    hashed_bytes = hashed.encode("utf-8")
    try:
        # Current format: bcrypt(sha256(password))
        if bcrypt.checkpw(_prehash(plain), hashed_bytes):
            return True
    except Exception:
        pass
    try:
        # Legacy format: bcrypt(password) — used by passlib 1.7.4
        if bcrypt.checkpw(plain.encode("utf-8"), hashed_bytes):
            return True
    except Exception:
        pass
    return False


def needs_rehash(plain: str, hashed: str) -> bool:
    """
    Returns True if the stored hash uses the old plain-bcrypt format
    (no SHA-256 prehash) so the caller can silently upgrade it.
    """
    hashed_bytes = hashed.encode("utf-8")
    try:
        # New format matches → no rehash needed
        if bcrypt.checkpw(_prehash(plain), hashed_bytes):
            return False
    except Exception:
        pass
    try:
        # Old format matches → rehash needed
        if bcrypt.checkpw(plain.encode("utf-8"), hashed_bytes):
            return True
    except Exception:
        pass
    return False


def _parse_expiry(raw: str) -> int:
    """Convert JWT_EXPIRES_IN like '7d' or '24h' to seconds."""
    raw = raw.strip()
    if raw.endswith("d"):
        return int(raw[:-1]) * 86400
    if raw.endswith("h"):
        return int(raw[:-1]) * 3600
    if raw.endswith("m"):
        return int(raw[:-1]) * 60
    return int(raw)


def create_token(user_id: str) -> str:
    expiry_seconds = _parse_expiry(settings.jwt_expires_in)
    expire = datetime.utcnow() + timedelta(seconds=expiry_seconds)
    payload = {"userId": user_id, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def _decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is invalid or has expired. Please log in again.",
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: Session = Depends(get_db),
):
    from app.db.models import User

    payload = _decode_token(credentials.credentials)
    user_id = payload.get("userId")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.")

    user = db.query(User).filter(User.id == user_id, User.status != "DELETED").first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or account deleted.")
    return user


def get_optional_user(
    credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False)),
    db: Session = Depends(get_db),
):
    if credentials is None:
        return None
    try:
        return get_current_user(credentials, db)
    except HTTPException:
        return None
