import hashlib
import os
import random
import re
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.security import create_token, get_current_user, hash_password, needs_rehash, verify_password
from app.db.models import PasswordResetToken, User
from app.db.session import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])


def _ok(message: str, data=None, code: int = 200):
    return {"success": True, "message": message, "data": data}


def _sanitize(user: User) -> dict:
    return {
        "id": str(user.id),
        "fullName": user.full_name,
        "email": user.email,
        "role": user.role,
        "status": user.status,
        "phoneNumber": user.phone_number,
        "location": user.location,
        "language": user.language,
        "emailVerifiedAt": user.email_verified_at.isoformat() if user.email_verified_at else None,
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else None,
        "createdAt": user.created_at.isoformat() if user.created_at else None,
        "updatedAt": user.updated_at.isoformat() if user.updated_at else None,
    }


# ── Schemas ────────────────────────────────────────────────────────────

class RegisterBody(BaseModel):
    fullName: str
    email: str
    password: str


class LoginBody(BaseModel):
    email: str
    password: str


class UpdateProfileBody(BaseModel):
    fullName: str | None = None
    location: str | None = None
    language: str | None = None
    phoneNumber: str | None = None


class ChangePasswordBody(BaseModel):
    currentPassword: str
    newPassword: str


# ── Routes ─────────────────────────────────────────────────────────────

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterBody, db: Session = Depends(get_db)):
    if not body.fullName or not body.email or not body.password:
        raise HTTPException(400, "Full name, email, and password are required.")
    if len(body.fullName.strip()) < 3:
        raise HTTPException(400, "Full name must be at least 3 characters.")
    if not re.match(r"\S+@\S+\.\S+", body.email):
        raise HTTPException(400, "Please provide a valid email address.")
    if len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters.")

    email = body.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "An account with this email already exists.")

    user = User(
        full_name=body.fullName.strip(),
        email=email,
        password_hash=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_token(str(user.id))
    return _ok("Account created successfully.", {"user": _sanitize(user), "token": token})


@router.post("/login")
def login(body: LoginBody, db: Session = Depends(get_db)):
    if not body.email or not body.password:
        raise HTTPException(400, "Email and password are required.")

    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password.")

    # Silently upgrade legacy passlib hashes to the new SHA-256+bcrypt format.
    # This runs only once per user, on their first login after the migration.
    if needs_rehash(body.password, user.password_hash):
        user.password_hash = hash_password(body.password)

    user.last_login_at = datetime.utcnow()
    db.commit()
    db.refresh(user)

    token = create_token(str(user.id))
    return _ok("Logged in successfully.", {"user": _sanitize(user), "token": token})


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _ok("Profile fetched successfully.", {"user": _sanitize(current_user)})


@router.patch("/profile")
def update_profile(
    body: UpdateProfileBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    valid_languages = {"ENGLISH", "HINDI", "MARATHI", "TELUGU", "TAMIL", "KANNADA"}
    updates = {}

    if body.fullName is not None:
        if len(body.fullName.strip()) < 3:
            raise HTTPException(400, "Full name must be at least 3 characters.")
        updates["full_name"] = body.fullName.strip()

    if body.location is not None:
        updates["location"] = body.location.strip() or None

    if body.language is not None:
        if body.language not in valid_languages:
            raise HTTPException(400, f"Language must be one of: {', '.join(valid_languages)}")
        updates["language"] = body.language

    if body.phoneNumber is not None:
        updates["phone_number"] = body.phoneNumber.strip() or None

    if not updates:
        raise HTTPException(400, "No fields to update.")

    user = db.query(User).filter(User.id == current_user.id).first()
    for key, value in updates.items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)

    return _ok("Profile updated successfully.", {"user": _sanitize(user)})


@router.patch("/password")
def change_password(
    body: ChangePasswordBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.currentPassword or not body.newPassword:
        raise HTTPException(400, "Current password and new password are required.")
    if len(body.newPassword) < 6:
        raise HTTPException(400, "New password must be at least 6 characters.")
    if body.currentPassword == body.newPassword:
        raise HTTPException(400, "New password must be different from current password.")

    user = db.query(User).filter(User.id == current_user.id).first()
    if not verify_password(body.currentPassword, user.password_hash):
        raise HTTPException(401, "Current password is incorrect.")

    user.password_hash = hash_password(body.newPassword)
    db.commit()

    return _ok("Password changed successfully.")


# ── Forgot Password ─────────────────────────────────────────────────────

class ForgotPasswordBody(BaseModel):
    email: str


class VerifyOtpBody(BaseModel):
    email: str
    otp: str


class ResetPasswordBody(BaseModel):
    email: str
    otp: str
    newPassword: str


def _hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode()).hexdigest()


@router.post("/forgot-password")
def forgot_password(body: ForgotPasswordBody, db: Session = Depends(get_db)):
    """
    Generate a 6-digit OTP and store it (hashed) in the DB.
    In development, the OTP is printed to the console.
    In production, plug in your SMTP service here to send an email.
    """
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    # Always return 200 to avoid leaking whether the email exists
    if not user:
        return _ok("If this email is registered, you will receive a reset code.")

    # Invalidate any existing unused tokens for this user
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used == False,
    ).delete()

    otp = str(random.randint(100000, 999999))
    expires_at = datetime.utcnow() + timedelta(minutes=15)

    token = PasswordResetToken(
        user_id=user.id,
        token_hash=_hash_otp(otp),
        expires_at=expires_at,
    )
    db.add(token)
    db.commit()

    # ── Email sending (add SMTP config to .env to enable) ─────────────
    smtp_host = os.environ.get("SMTP_HOST")
    if smtp_host:
        try:
            import smtplib
            from email.mime.text import MIMEText
            msg = MIMEText(
                f"Your AgroMind AI password reset code is: {otp}\n\nThis code expires in 15 minutes."
            )
            msg["Subject"] = "AgroMind AI — Password Reset Code"
            msg["From"] = os.environ.get("SMTP_FROM", "noreply@agromind.ai")
            msg["To"] = email
            with smtplib.SMTP(smtp_host, int(os.environ.get("SMTP_PORT", 587))) as s:
                s.starttls()
                s.login(os.environ.get("SMTP_USER", ""), os.environ.get("SMTP_PASS", ""))
                s.send_message(msg)
        except Exception as exc:
            print(f"[ForgotPassword] Email send failed: {exc}")
    else:
        # DEV MODE: print OTP to console
        print(f"[ForgotPassword] OTP for {email}: {otp} (expires in 15 min)")

    return _ok("If this email is registered, you will receive a reset code.")


@router.post("/verify-reset-otp")
def verify_reset_otp(body: VerifyOtpBody, db: Session = Depends(get_db)):
    """Validate a reset OTP without consuming it (pre-check before new password screen)."""
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(400, "Invalid or expired reset code.")

    token = db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.token_hash == _hash_otp(body.otp),
        PasswordResetToken.used == False,
        PasswordResetToken.expires_at > datetime.utcnow(),
    ).first()

    if not token:
        raise HTTPException(400, "Invalid or expired reset code.")

    return _ok("Code verified. You may now set a new password.")


@router.post("/reset-password")
def reset_password(body: ResetPasswordBody, db: Session = Depends(get_db)):
    """Reset the user's password using a valid OTP."""
    if len(body.newPassword) < 6:
        raise HTTPException(400, "Password must be at least 6 characters.")

    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(400, "Invalid or expired reset code.")

    token = db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.token_hash == _hash_otp(body.otp),
        PasswordResetToken.used == False,
        PasswordResetToken.expires_at > datetime.utcnow(),
    ).first()

    if not token:
        raise HTTPException(400, "Invalid or expired reset code.")

    # Mark token as used and update password
    token.used = True
    user.password_hash = hash_password(body.newPassword)
    db.commit()

    return _ok("Password reset successfully. You can now log in with your new password.")
