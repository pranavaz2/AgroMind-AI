import re
from datetime import datetime

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.models import Farm, FarmingReminder, Notification, NotificationToken, User
from app.db.session import get_db
from app.routers.weather import _normalize as _normalize_weather
from app.core.config import get_settings

router = APIRouter(prefix="/notifications", tags=["Notifications"])
settings = get_settings()

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
OPENWEATHER_URL = "https://api.openweathermap.org/data/2.5/weather"


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _is_expo_token(token: str) -> bool:
    return bool(re.match(r"^Expo(nent)?PushToken\[[\w-]+\]$", token))


async def _send_expo(messages: list[dict]) -> list:
    if not messages:
        return []
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            EXPO_PUSH_URL,
            json=messages,
            headers={"Content-Type": "application/json"},
        )
    payload = resp.json()
    if not resp.is_success:
        errors = payload.get("errors", [])
        msg = errors[0].get("message", "Expo push delivery failed.") if errors else "Expo push delivery failed."
        raise HTTPException(502, msg)
    return payload.get("data", [])


async def _send_push_to_user(db: Session, user_id, type_: str, title: str, body_text: str, data: dict = None):
    tokens = db.query(NotificationToken).filter(NotificationToken.user_id == user_id).all()
    valid = [t for t in tokens if _is_expo_token(t.token)]

    notification = Notification(
        user_id=user_id,
        type=type_,
        title=title,
        body=body_text,
        data=data or {},
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)

    if valid:
        messages = [
            {
                "to": t.token,
                "sound": "default",
                "title": title,
                "body": body_text,
                "data": {"notificationId": str(notification.id), "type": type_, **(data or {})},
            }
            for t in valid
        ]
        await _send_expo(messages)

        for t in valid:
            t.last_used_at = datetime.utcnow()
        db.commit()

    return notification


# ── Schemas ────────────────────────────────────────────────────────────

class RegisterTokenBody(BaseModel):
    token: str
    platform: str | None = None
    deviceName: str | None = None


class UnregisterTokenBody(BaseModel):
    token: str


class ReminderBody(BaseModel):
    title: str
    body: str
    scheduledFor: str
    isRecurring: bool = False
    recurrenceRule: str | None = None


class WeatherAlertBody(BaseModel):
    latitude: float
    longitude: float


class TestNotificationBody(BaseModel):
    title: str = "Test notification"
    body: str = "AgroMind push is working!"


# ── Routes ─────────────────────────────────────────────────────────────

@router.post("/register-token")
def register_token(
    body: RegisterTokenBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not _is_expo_token(body.token):
        raise HTTPException(400, "A valid Expo push token is required.")

    existing = db.query(NotificationToken).filter(NotificationToken.token == body.token).first()
    if existing:
        existing.user_id = current_user.id
        existing.platform = body.platform
        existing.device_name = body.deviceName
        existing.last_used_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        saved = existing
    else:
        saved = NotificationToken(
            user_id=current_user.id,
            token=body.token,
            platform=body.platform,
            device_name=body.deviceName,
        )
        db.add(saved)
        db.commit()
        db.refresh(saved)

    return _ok("Token registered.", {
        "id": str(saved.id),
        "token": saved.token,
        "platform": saved.platform,
        "deviceName": saved.device_name,
    })


@router.delete("/register-token")
def unregister_token(
    body: UnregisterTokenBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deleted = db.query(NotificationToken).filter(
        NotificationToken.user_id == current_user.id,
        NotificationToken.token == body.token,
    ).delete()
    db.commit()
    return _ok("Token unregistered.", {"removed": deleted})


@router.get("/reminders")
def list_reminders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reminders = (
        db.query(FarmingReminder)
        .filter(FarmingReminder.user_id == current_user.id)
        .order_by(FarmingReminder.scheduled_for.asc())
        .all()
    )
    return _ok("Reminders fetched.", {
        "reminders": [
            {
                "id": str(r.id),
                "title": r.title,
                "body": r.body,
                "scheduledFor": r.scheduled_for.isoformat() if r.scheduled_for else None,
                "isRecurring": r.is_recurring,
                "recurrenceRule": r.recurrence_rule,
                "lastSentAt": r.last_sent_at.isoformat() if r.last_sent_at else None,
                "createdAt": r.created_at.isoformat() if r.created_at else None,
            }
            for r in reminders
        ]
    })


@router.post("/reminders", status_code=201)
def schedule_reminder(
    body: ReminderBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.title or not body.body or not body.scheduledFor:
        raise HTTPException(400, "Title, body, and scheduledFor are required.")

    try:
        scheduled = datetime.fromisoformat(body.scheduledFor.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(400, "scheduledFor must be a valid date.")

    reminder = FarmingReminder(
        user_id=current_user.id,
        title=body.title,
        body=body.body,
        scheduled_for=scheduled,
        is_recurring=body.isRecurring,
        recurrence_rule=body.recurrenceRule,
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)

    return _ok("Reminder scheduled.", {
        "id": str(reminder.id),
        "title": reminder.title,
        "scheduledFor": reminder.scheduled_for.isoformat(),
    })


@router.post("/weather-alerts")
async def send_weather_alerts(
    body: WeatherAlertBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not settings.openweather_api_key:
        raise HTTPException(503, "OpenWeather API key is not configured.")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(OPENWEATHER_URL, params={
                "lat": body.latitude, "lon": body.longitude,
                "appid": settings.openweather_api_key, "units": "metric",
            })
        weather = _normalize_weather(resp.json())
    except Exception:
        raise HTTPException(502, "Unable to reach OpenWeather.")

    alerts = weather.get("insights", {}).get("alerts", [])
    for alert in alerts[:2]:
        await _send_push_to_user(
            db, current_user.id, "WEATHER_ALERT",
            alert["title"], alert["message"],
            {"alertType": alert["type"], "severity": alert["severity"]},
        )

    return _ok("Weather alerts sent.", {"sent": len(alerts[:2]), "weather": weather})


@router.post("/test")
async def send_test(
    body: TestNotificationBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notification = await _send_push_to_user(
        db, current_user.id, "FARMING_REMINDER", body.title, body.body
    )
    return _ok("Test notification sent.", {"notificationId": str(notification.id)})
