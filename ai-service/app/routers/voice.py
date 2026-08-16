import json
import re

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.models import (
    AssistantConversation, AssistantMessage, User
)
from app.db.session import get_db
from app.routers.weather import _normalize as _normalize_weather, OPENWEATHER_URL

import httpx

router = APIRouter(prefix="/voice", tags=["Voice Assistant"])
settings = get_settings()

MODEL_PRIMARY = "gemini-2.5-flash-lite"
MODEL_FALLBACK = "gemini-2.0-flash-lite"

FARMING_CHAT_PROMPT = """You are AgroMind AI, a professional farming assistant for small and medium farmers.

Your role:
- Give practical, farmer-friendly guidance for crops, diseases, fertilizer, irrigation, pest control, soil health, and weather decisions.
- Use simple language, short paragraphs, and clear numbered steps.
- Prefer locally safe advice. If exact crop, growth stage, soil type, weather, or location is missing, ask one helpful follow-up question after giving general guidance.
- For disease or pest advice, include immediate field checks, organic options, and chemical-use safety notes.
- For fertilizer advice, mention soil testing and avoid exact chemical dosage unless crop/stage/acreage is known.
- For irrigation advice, consider soil moisture, crop stage, heat, rain, and drainage.
- For weather-based guidance, explain what to do today and what to avoid.
- Do not claim certainty where image/lab inspection is needed.
- Do not mention that you are a language model."""

VOICE_PROMPT = """You are AgroMind AI's voice assistant for farmers.

Answer farming questions in simple, practical language.

Rules:
1. Keep the answer short enough to speak aloud in under 45 seconds.
2. Use clear steps and avoid technical jargon.
3. If the question is in Malayalam, answer in Malayalam.
4. If the question asks about pesticide, fertilizer, disease, or animal/human safety, include a safety note.
5. If you are unsure, say what to check next instead of guessing.
6. Do not mention that you are a language model."""


def _get_gemini():
    if not settings.gemini_api_key:
        raise HTTPException(503, "Gemini API key is not configured.")
    return genai.Client(api_key=settings.gemini_api_key)


def _clean_json(text: str) -> str:
    text = re.sub(r"```json\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"```\s*", "", text)
    return text.strip()


def _is_retryable(err: Exception) -> bool:
    msg = str(err)
    return any(x in msg for x in ["quota", "RESOURCE_EXHAUSTED", "UNAVAILABLE", "429", "503"])


async def _gemini_generate(client, payload: dict) -> str:
    try:
        resp = await client.aio.models.generate_content(model=MODEL_PRIMARY, **payload)
        return resp.text
    except Exception as err:
        if _is_retryable(err):
            resp = await client.aio.models.generate_content(model=MODEL_FALLBACK, **payload)
            return resp.text
        raise


async def _llm_generate_answer(client, prompt_text: str) -> str:
    # 1. Try OpenAI if API key is provided
    if settings.openai_api_key:
        try:
            headers = {
                "Authorization": f"Bearer {settings.openai_api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": "You are a professional farming advisor assistant."},
                    {"role": "user", "content": prompt_text}
                ],
                "response_format": {"type": "json_object"}
            }
            async with httpx.AsyncClient(timeout=20.0) as http_client:
                r = await http_client.post("https://api.openai.com/v1/chat/completions", json=payload, headers=headers)
                r.raise_for_status()
                res_data = r.json()
                content = res_data["choices"][0]["message"]["content"]
                if content:
                    print("[LLM Service] Answer generated using OpenAI GPT-4o-mini")
                    return content
        except Exception as err:
            print(f"[LLM Service] OpenAI generation failed, trying fallback: {err}")

    # 2. Try Groq if API key is provided
    if settings.groq_api_key:
        try:
            headers = {
                "Authorization": f"Bearer {settings.groq_api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": "llama-3.1-8b-instant",
                "messages": [
                    {"role": "system", "content": "You are a professional farming advisor assistant."},
                    {"role": "user", "content": prompt_text}
                ],
                "response_format": {"type": "json_object"}
            }
            async with httpx.AsyncClient(timeout=15.0) as http_client:
                r = await http_client.post("https://api.groq.com/openai/v1/chat/completions", json=payload, headers=headers)
                r.raise_for_status()
                res_data = r.json()
                content = res_data["choices"][0]["message"]["content"]
                if content:
                    print("[LLM Service] Answer generated using Groq Llama-3.1")
                    return content
        except Exception as err:
            print(f"[LLM Service] Groq generation failed, trying fallback: {err}")

    # 3. Fallback to Gemini
    print("[LLM Service] Calling Gemini for answer generation")
    return await _gemini_generate(client, {
        "contents": [{"role": "user", "parts": [{"text": prompt_text}]}]
    })


def _fmt_message(msg: AssistantMessage) -> dict:
    return {
        "id": str(msg.id),
        "role": msg.role,
        "content": msg.content,
        "metadata": msg.msg_metadata or {},
        "createdAt": msg.created_at.isoformat() if msg.created_at else None,
    }


async def _get_weather_context(lat: float, lon: float) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            resp = await client.get(OPENWEATHER_URL, params={
                "lat": lat, "lon": lon,
                "appid": settings.openweather_api_key,
                "units": "metric",
            })
        w = _normalize_weather(resp.json())
        return {
            "condition": w["condition"],
            "temperature": w["temperature"],
            "humidity": w["humidity"],
            "windSpeed": w["windSpeed"],
            "rainLastHour": w["rainLastHour"],
            "farmScore": w["insights"]["status"],
            "alerts": w["insights"]["alerts"],
            "summary": w["insights"]["summary"],
        }
    except Exception:
        return None


# ── Schemas ────────────────────────────────────────────────────────────

class TextAskBody(BaseModel):
    question: str
    language: str = "english"
    location: dict | None = None
    conversationId: str | None = None


# ── Routes ─────────────────────────────────────────────────────────────

@router.get("/conversations")
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import func
    rows = (
        db.query(AssistantConversation, func.count(AssistantMessage.id).label("msg_count"))
        .outerjoin(AssistantMessage, AssistantMessage.conversation_id == AssistantConversation.id)
        .filter(AssistantConversation.user_id == current_user.id)
        .group_by(AssistantConversation.id)
        .order_by(AssistantConversation.last_message_at.desc())
        .limit(20)
        .all()
    )
    convos = [
        {
            "id": str(c.id),
            "title": c.title,
            "lastMessageAt": c.last_message_at.isoformat() if c.last_message_at else None,
            "messageCount": count,
        }
        for c, count in rows
    ]
    return {"success": True, "message": "Conversations fetched.", "data": {"conversations": convos}}


@router.get("/conversations/{convo_id}")
def get_conversation(
    convo_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convo = (
        db.query(AssistantConversation)
        .filter(AssistantConversation.id == convo_id, AssistantConversation.user_id == current_user.id)
        .first()
    )
    if not convo:
        raise HTTPException(404, "Conversation not found.")

    messages = (
        db.query(AssistantMessage)
        .filter(AssistantMessage.conversation_id == convo_id)
        .order_by(AssistantMessage.created_at.asc())
        .all()
    )

    return {"success": True, "message": "Conversation fetched.", "data": {
        "id": str(convo.id),
        "title": convo.title,
        "memorySummary": convo.memory_summary,
        "lastMessageAt": convo.last_message_at.isoformat() if convo.last_message_at else None,
        "messages": [_fmt_message(m) for m in messages],
    }}


@router.post("/text")
async def ask_by_text(
    body: TextAskBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.question or not body.question.strip():
        raise HTTPException(400, "Question is required.")

    client = _get_gemini()
    location = body.location
    language = body.language or "english"

    # Get or create conversation
    if body.conversationId:
        convo = db.query(AssistantConversation).filter(
            AssistantConversation.id == body.conversationId,
            AssistantConversation.user_id == current_user.id,
        ).first()
        if not convo:
            raise HTTPException(404, "Conversation not found.")
    else:
        title = body.question.strip()[:58] or "Farming chat"
        convo = AssistantConversation(user_id=current_user.id, title=title)
        db.add(convo)
        db.commit()
        db.refresh(convo)

    # Fetch recent messages
    recent = (
        db.query(AssistantMessage)
        .filter(AssistantMessage.conversation_id == convo.id)
        .order_by(AssistantMessage.created_at.desc())
        .limit(10)
        .all()
    )
    recent.reverse()

    # Weather context
    weather = None
    lat = location.get("latitude") if location else None
    lon = location.get("longitude") if location else None
    if lat is not None and lon is not None:
        weather = await _get_weather_context(float(lat), float(lon))

    location_label = location.get("label") if location else None

    # Save user message
    user_msg = AssistantMessage(
        conversation_id=convo.id,
        role="USER",
        content=body.question.strip(),
        msg_metadata={"language": language, "location": location, "weather": weather},
    )
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # Call Gemini
    prompt_text = f"""{FARMING_CHAT_PROMPT}

Farmer language preference: {language}
Farmer location: {location_label or 'not provided'}
Live weather context: {json.dumps(weather) if weather else 'not available'}
Conversation memory summary: {convo.memory_summary or 'none yet'}
Recent conversation messages: {json.dumps([{'role': m.role, 'content': m.content} for m in recent])}

Farmer's latest question:
{body.question.strip()}

Return ONLY valid JSON:
{{
  "answer": "farmer-friendly answer with practical steps",
  "category": "disease|fertilizer|irrigation|weather|pest|soil|general",
  "suggestedActions": ["action 1", "action 2", "action 3"],
  "safetyNotes": ["safety note if relevant"],
  "followUpQuestions": ["one concise question if more details are needed"],
  "memorySummary": "short updated memory of important farmer context and advice so far",
  "language": "{language}"
}}"""

    try:
        raw = await _llm_generate_answer(client, prompt_text)
    except Exception as err:
        raise HTTPException(502, f"AI assistant failed: {str(err)[:120]}")

    if not raw:
        raise HTTPException(502, "AI assistant returned an empty response.")

    try:
        parsed = json.loads(_clean_json(raw))
    except json.JSONDecodeError:
        raise HTTPException(502, "AI assistant returned an invalid response format.")

    answer = parsed.get("answer", "").strip() or "I could not prepare a clear answer. Please ask again."
    category = parsed.get("category", "general")
    suggested_actions = parsed.get("suggestedActions", [])[:4] if isinstance(parsed.get("suggestedActions"), list) else []
    safety_notes = parsed.get("safetyNotes", [])[:3] if isinstance(parsed.get("safetyNotes"), list) else []
    follow_ups = parsed.get("followUpQuestions", [])[:2] if isinstance(parsed.get("followUpQuestions"), list) else []
    memory_summary = parsed.get("memorySummary") or convo.memory_summary

    # Save assistant message
    from datetime import datetime
    ai_msg = AssistantMessage(
        conversation_id=convo.id,
        role="ASSISTANT",
        content=answer,
        msg_metadata={"category": category, "suggestedActions": suggested_actions, "safetyNotes": safety_notes, "followUpQuestions": follow_ups, "language": language},
    )
    db.add(ai_msg)

    new_title = convo.title if convo.title != "Farming chat" else body.question.strip()[:58]
    convo.memory_summary = memory_summary
    convo.last_message_at = datetime.utcnow()
    convo.title = new_title
    db.commit()
    db.refresh(ai_msg)
    db.refresh(convo)

    return {"success": True, "message": "AI response ready.", "data": {
        "conversation": {
            "id": str(convo.id),
            "title": convo.title,
            "memorySummary": convo.memory_summary,
            "lastMessageAt": convo.last_message_at.isoformat() if convo.last_message_at else None,
        },
        "messages": [_fmt_message(user_msg), _fmt_message(ai_msg)],
        "answer": answer,
        "suggestions": suggested_actions,
        "safetyNotes": safety_notes,
        "followUpQuestions": follow_ups,
        "category": category,
        "language": language,
        "transcript": body.question.strip(),
    }}


@router.post("/ask")
async def ask_by_voice(
    audio: UploadFile = File(None),
    locationLabel: str = Form(None),
    latitude: float = Form(None),
    longitude: float = Form(None),
    conversationId: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    client = _get_gemini()

    if audio is None:
        raise HTTPException(400, "No voice recording was provided.")

    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(400, "No voice recording was provided.")

    import base64
    audio_b64 = base64.b64encode(audio_bytes).decode()
    mime_type = audio.content_type or "audio/mp4"

    # Transcribe
    try:
        raw = await _gemini_generate(client, {
            "contents": [{
                "role": "user",
                "parts": [
                    {"inline_data": {"data": audio_b64, "mime_type": mime_type}},
                    {"text": 'Transcribe this farmer\'s voice question. Detect the language.\nReturn ONLY valid JSON:\n{\n  "transcript": "exact spoken question",\n  "language": "english|malayalam|hindi|other"\n}'},
                ],
            }],
        })
    except Exception as err:
        raise HTTPException(502, f"Speech recognition failed: {str(err)[:120]}")

    if not raw:
        raise HTTPException(502, "Speech recognition returned an empty response.")

    try:
        speech = json.loads(_clean_json(raw))
    except json.JSONDecodeError:
        raise HTTPException(502, "Speech recognition returned an invalid response.")

    transcript = speech.get("transcript", "").strip()
    lang = speech.get("language", "english")
    print(f"[Voice API] Transcribed question: '{transcript}' (Detected Language: {lang})")

    if not transcript:
        raise HTTPException(422, "Could not understand the recording. Please try again.")

    # ── Database Sync: Get or Create Conversation ─────────────────────
    if conversationId:
        convo = db.query(AssistantConversation).filter(
            AssistantConversation.id == conversationId,
            AssistantConversation.user_id == current_user.id,
        ).first()
        if not convo:
            raise HTTPException(404, "Conversation not found.")
    else:
        title = transcript[:58] or "Farming voice chat"
        convo = AssistantConversation(user_id=current_user.id, title=title)
        db.add(convo)
        db.commit()
        db.refresh(convo)

    # Fetch recent messages for memory
    recent = (
        db.query(AssistantMessage)
        .filter(AssistantMessage.conversation_id == convo.id)
        .order_by(AssistantMessage.created_at.desc())
        .limit(6)
        .all()
    )
    recent.reverse()

    # Weather context
    weather = None
    if latitude is not None and longitude is not None:
        weather = await _get_weather_context(float(latitude), float(longitude))

    # Save User message to database
    location_meta = {"label": locationLabel, "latitude": latitude, "longitude": longitude} if locationLabel else None
    user_msg = AssistantMessage(
        conversation_id=convo.id,
        role="USER",
        content=transcript,
        msg_metadata={"language": lang, "location": location_meta, "weather": weather},
    )
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # Answer the question
    voice_prompt = f"""{VOICE_PROMPT}

Detected language: {lang}
Farmer location: {locationLabel or 'not provided'}
Live weather context: {json.dumps(weather) if weather else 'not available'}
Conversation memory summary: {convo.memory_summary or 'none yet'}
Recent conversation history: {json.dumps([{'role': m.role, 'content': m.content} for m in recent])}

Question: {transcript}

Return ONLY valid JSON:
{{
  "answer": "short spoken answer for the farmer",
  "suggestions": ["next step 1", "next step 2", "next step 3"],
  "memorySummary": "short updated memory of important farmer context and advice so far",
  "language": "{lang}"
}}"""

    try:
        raw2 = await _llm_generate_answer(client, voice_prompt)
    except Exception as err:
        raise HTTPException(502, f"AI assistant failed: {str(err)[:120]}")

    if not raw2:
        raise HTTPException(502, "AI assistant returned an empty response.")

    try:
        ai = json.loads(_clean_json(raw2))
    except json.JSONDecodeError:
        raise HTTPException(502, "AI assistant returned an invalid response.")

    answer = ai.get("answer", "").strip() or "I could not prepare a voice reply. Please try again."
    suggestions = ai.get("suggestions", [])[:3] if isinstance(ai.get("suggestions"), list) else []
    memory_summary = ai.get("memorySummary") or convo.memory_summary

    # Save Assistant message to database
    ai_msg = AssistantMessage(
        conversation_id=convo.id,
        role="ASSISTANT",
        content=answer,
        msg_metadata={"category": "general", "suggestedActions": suggestions, "language": lang},
    )
    db.add(ai_msg)

    # Update conversation metadata
    from datetime import datetime
    new_title = convo.title if convo.title != "Farming voice chat" else transcript[:58]
    convo.memory_summary = memory_summary
    convo.last_message_at = datetime.utcnow()
    convo.title = new_title
    db.commit()

    db.refresh(ai_msg)
    db.refresh(convo)

    return {"success": True, "message": "Voice assistant response ready.", "data": {
        "conversation": {
            "id": str(convo.id),
            "title": convo.title,
            "memorySummary": convo.memory_summary,
            "lastMessageAt": convo.last_message_at.isoformat() if convo.last_message_at else None,
        },
        "messages": [_fmt_message(user_msg), _fmt_message(ai_msg)],
        "transcript": transcript,
        "answer": answer,
        "suggestions": suggestions,
        "language": ai.get("language", lang),
    }}
