import re

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.models import User

router = APIRouter(prefix="/weather", tags=["Weather"])
settings = get_settings()

OPENWEATHER_URL = "https://api.openweathermap.org/data/2.5/weather"


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _to_num(val):
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def _build_insights(w: dict) -> dict:
    temp = w["temperature"]
    humidity = w["humidity"]
    wind = w["windSpeed"]
    raining = w["isRaining"]
    rain1h = w["rainLastHour"]

    alerts = []
    suggestions = []

    if raining or rain1h > 0:
        alerts.append({
            "type": "rain", "severity": "warning",
            "title": "Rain alert",
            "message": "Delay pesticide spraying and keep harvested produce covered.",
        })
        suggestions.append("Pause spraying until leaves are dry to avoid chemical runoff.")

    if temp >= 38:
        alerts.append({
            "type": "heat", "severity": "danger",
            "title": "Heat warning",
            "message": "High heat can stress crops and increase irrigation demand.",
        })
        suggestions.append("Irrigate during early morning or evening to reduce evaporation.")
    elif temp >= 34:
        alerts.append({
            "type": "heat", "severity": "warning",
            "title": "Warm field conditions",
            "message": "Monitor young plants for wilting during peak afternoon heat.",
        })

    if humidity >= 80:
        suggestions.append("High humidity can favor fungal disease; inspect leaves closely.")
    elif humidity <= 35:
        suggestions.append("Low humidity may dry topsoil quickly; check soil moisture before noon.")

    if wind >= 8:
        alerts.append({
            "type": "wind", "severity": "warning",
            "title": "Windy conditions",
            "message": "Avoid spraying while winds are strong to prevent drift.",
        })

    if not suggestions:
        suggestions.append("Weather looks suitable for routine field inspection and light farm work.")

    score = max(
        35,
        100
        - (25 if temp >= 38 else 12 if temp >= 34 else 0)
        - (14 if humidity >= 85 else 8 if humidity >= 80 else 0)
        - (22 if raining else 0)
        - (10 if wind >= 8 else 0),
    )

    status_label = (
        "Excellent" if score >= 80 else
        "Good" if score >= 65 else
        "Caution" if score >= 50 else
        "Risky"
    )

    return {
        "status": status_label,
        "score": score,
        "alerts": alerts,
        "suggestions": suggestions[:4],
        "summary": suggestions[0],
    }


def _normalize(payload: dict) -> dict:
    current = (payload.get("weather") or [{}])[0]
    main = payload.get("main") or {}
    wind = payload.get("wind") or {}
    rain = payload.get("rain") or {}
    clouds = payload.get("clouds") or {}

    desc = f"{current.get('main', '')} {current.get('description', '')}"
    w = {
        "location": {
            "name": payload.get("name", "Current location"),
            "country": (payload.get("sys") or {}).get("country"),
            "latitude": (payload.get("coord") or {}).get("lat"),
            "longitude": (payload.get("coord") or {}).get("lon"),
        },
        "condition": current.get("main", "Weather"),
        "description": current.get("description", "Current conditions"),
        "icon": current.get("icon"),
        "temperature": round(_to_num(main.get("temp")) or 0),
        "feelsLike": round(_to_num(main.get("feels_like")) or 0),
        "humidity": round(_to_num(main.get("humidity")) or 0),
        "pressure": round(_to_num(main.get("pressure")) or 0),
        "windSpeed": round((_to_num(wind.get("speed")) or 0), 1),
        "cloudCover": round(_to_num(clouds.get("all")) or 0),
        "rainLastHour": round((_to_num(rain.get("1h")) or 0), 1),
        "isRaining": bool(re.search(r"rain|drizzle|thunderstorm", desc, re.IGNORECASE)),
        "observedAt": None,
    }

    if payload.get("dt"):
        from datetime import datetime, timezone
        w["observedAt"] = datetime.fromtimestamp(payload["dt"], tz=timezone.utc).isoformat()
    else:
        from datetime import datetime, timezone
        w["observedAt"] = datetime.now(tz=timezone.utc).isoformat()

    w["insights"] = _build_insights(w)
    return w


@router.get("/current")
async def get_current_weather(
    lat: float = Query(...),
    lon: float = Query(...),
    current_user: User = Depends(get_current_user),
):
    if not settings.openweather_api_key:
        raise HTTPException(503, "OpenWeather API key is not configured on the server.")

    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise HTTPException(400, "Valid latitude and longitude are required.")

    params = {
        "lat": str(lat),
        "lon": str(lon),
        "appid": settings.openweather_api_key,
        "units": "metric",
    }

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(OPENWEATHER_URL, params=params)
    except httpx.RequestError:
        raise HTTPException(502, "Unable to reach OpenWeather. Please try again later.")

    if not response.is_success:
        payload = response.json()
        msg = payload.get("message", "Weather provider request failed.")
        code = 503 if response.status_code == 401 else response.status_code
        raise HTTPException(code, f"OpenWeather error: {msg}")

    weather = _normalize(response.json())
    return _ok("Weather fetched successfully.", {"weather": weather})
