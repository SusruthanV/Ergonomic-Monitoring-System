import asyncio
import json
import re
import urllib.request
from datetime import date
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from database import (
    Appointment,
    DiseaseRiskRecord,
    EyeBlinkRecord,
    PostureRecord,
    PrivacySettings,
    ScoreAggregate,
    User,
    UserSession,
    get_session,
)
from models.exercise_recommender import ExerciseRecommender
from routes.assistant_locales_data import (
    classify_localized,
    get_localized_suggestions,
    language_name as get_language_name,
    localized_risk_label,
)
from routes.assistant_locales_replies import build_localized_reply
from routes.auth import get_current_user

router = APIRouter(prefix="/api/assistant", tags=["assistant"])
recommender = ExerciseRecommender()

RISK_LABELS = {
    "cervical_spondylosis": "Cervical spondylosis",
    "carpal_tunnel_syndrome": "Carpal tunnel syndrome",
    "text_neck": "Text neck",
    "scoliosis_risk": "Scoliosis risk",
    "lower_back_pain": "Lower back pain",
}

RISK_TIPS = {
    "cervical_spondylosis": "Keep your screen at eye level, avoid prolonged neck flexion, and do gentle neck tilts every 30-45 minutes.",
    "carpal_tunnel_syndrome": "Keep wrists neutral while typing, take hand/wrist breaks, and use a wrist-friendly keyboard or mouse position.",
    "text_neck": "Raise your phone or monitor closer to eye level instead of bending your neck down for long periods.",
    "scoliosis_risk": "Avoid leaning to one side, keep both feet flat, and alternate sitting with short standing breaks.",
    "lower_back_pain": "Support your lumbar curve, keep feet flat on the floor, and stand up and walk for 2-3 minutes every 30-45 minutes.",
}

DEFAULT_SUGGESTIONS = [
    "How are my scores?",
    "What posture risks do I have?",
    "Suggest exercises for me",
    "Tips for eye strain",
    "Do I need to see a doctor?",
    "My appointments",
]

SYMPTOM_KEYWORDS = [
    "pain", "ache", "hurt", "numb", "tingl", "stiff", "sore", "dizzy",
    "headache", "swell", "injur", "symptom", "medicine", "treatment",
    "cure", "see a doctor", "need a doctor", "should i see", "when to see",
]

APPOINTMENT_KEYWORDS = [
    "appoint", "booking", "book ", "consult", "nearby", "near me",
    "hospital", "clinic", "my appointments", "scheduled visit",
]

RISK_KEYWORDS = [
    "risk", "disease", "spondyl", "carpal", "scoliosis", "text neck",
    "condition", "disorder", "cervical",
]

EXERCISE_KEYWORDS = [
    "exercise", "stretch", "workout", "recommend", "routine", "movement",
]

EYE_KEYWORDS = [
    "eye", "blink", "vision", "visual", "dry eye", "screen time", "20-20",
]

POSTURE_KEYWORDS = [
    "posture", "shoulder", "spine", "slouch", "sitting", "how should i sit",
    "hunch", "neck angle",
]

PROGRESS_KEYWORDS = [
    "progress", "trend", "improv", "history", "compare", "report",
    "over time", "better", "worse",
]

SUMMARY_KEYWORDS = [
    "score", "grade", "summary", "stats", "how am i doing", "how am i",
    "result", "snapshot", "status", "overall",
]

SETUP_KEYWORDS = [
    "setup", "chair", "desk", "monitor", "keyboard", "mouse", "workstation",
    "height", "lighting", "screen position", "laptop", "standing desk", "workplace",
]

HELP_KEYWORDS = [
    "help", "what can you", "who are you", "feature", "capabilities", "what do you do",
]

GREETINGS = {
    "hi", "hello", "hey", "yo", "namaste", "hi there", "hello there",
    "good morning", "good afternoon", "good evening",
}


class ChatTurn(BaseModel):
    role: str = Field(..., pattern=r"^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=20)
    language: str = Field("en", pattern=r"^(en|ml|hi)$")


def _safe_json(value: Any) -> dict:
    if not value:
        return {}
    if isinstance(value, dict):
        return value
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, dict) else {}
    except (TypeError, json.JSONDecodeError):
        return {}


def _grade(score: float) -> str:
    if score >= 90:
        return "A"
    if score >= 80:
        return "B"
    if score >= 70:
        return "C"
    if score >= 60:
        return "D"
    return "F"


def _fmt(value: Any, digits: int = 1) -> str:
    try:
        return f"{float(value):.{digits}f}"
    except (TypeError, ValueError):
        return "N/A"


async def _gather_context(user: User, db: AsyncSession) -> dict:
    owned_session_ids = select(UserSession.id).where(UserSession.user_id == user.id)
    recent_result = await db.execute(
        select(ScoreAggregate)
        .where(ScoreAggregate.session_id.in_(owned_session_ids))
        .order_by(ScoreAggregate.timestamp.desc())
        .limit(10)
    )
    recent = list(recent_result.scalars().all())
    latest = recent[0] if recent else None

    averages = None
    if recent:
        averages = {
            "count": len(recent),
            "overall": round(sum(s.overall_score for s in recent) / len(recent), 1),
            "posture": round(sum(s.posture_score for s in recent) / len(recent), 1),
            "eye_blink": round(sum(s.eye_blink_score for s in recent) / len(recent), 1),
            "disease_risk": round(sum(s.disease_risk_score for s in recent) / len(recent), 1),
        }

    trend = None
    if len(recent) >= 4:
        half = len(recent) // 2
        newer = recent[:half]
        older = recent[len(recent) - half:]
        newer_avg = sum(s.overall_score for s in newer) / len(newer)
        older_avg = sum(s.overall_score for s in older) / len(older)
        delta = round(newer_avg - older_avg, 1)
        direction = "improving" if delta > 2 else "declining" if delta < -2 else "stable"
        trend = {"delta": delta, "direction": direction}

    risk_record_result = await db.execute(
        select(DiseaseRiskRecord)
        .where(DiseaseRiskRecord.session_id.in_(owned_session_ids))
        .order_by(DiseaseRiskRecord.timestamp.desc())
        .limit(1)
    )
    risk_record = risk_record_result.scalar_one_or_none()
    risk_scores = _safe_json(risk_record.risk_scores) if risk_record else {}
    overall_risk = float(risk_record.overall_risk_score or 0) if risk_record else None

    blink_result = await db.execute(
        select(EyeBlinkRecord)
        .where(EyeBlinkRecord.session_id.in_(owned_session_ids))
        .order_by(EyeBlinkRecord.timestamp.desc())
        .limit(1)
    )
    latest_blink = blink_result.scalar_one_or_none()

    posture_result = await db.execute(
        select(PostureRecord)
        .where(PostureRecord.session_id.in_(owned_session_ids))
        .order_by(PostureRecord.timestamp.desc())
        .limit(1)
    )
    latest_posture = posture_result.scalar_one_or_none()

    appointments_result = await db.execute(
        select(Appointment)
        .where(
            Appointment.user_id == user.id,
            Appointment.status.in_(["pending", "confirmed"]),
            Appointment.appointment_date >= date.today().isoformat(),
        )
        .order_by(Appointment.appointment_date.asc(), Appointment.appointment_time.asc())
    )
    upcoming_appointments = list(appointments_result.scalars().all())

    total_sessions_result = await db.execute(
        select(func.count()).select_from(UserSession).where(UserSession.user_id == user.id)
    )
    total_sessions = int(total_sessions_result.scalar() or 0)

    exercises = recommender.get_recommendations(
        risk_scores=risk_scores,
        posture_score=latest.posture_score if latest else 100,
        blink_rate=latest_blink.blink_rate if latest_blink else 17.0,
    )[:3]

    return {
        "latest": {
            "overall": float(latest.overall_score),
            "posture": float(latest.posture_score),
            "eye_blink": float(latest.eye_blink_score),
            "disease_risk": float(latest.disease_risk_score),
            "duration": float(latest.session_duration_minutes or 0),
            "timestamp": latest.timestamp.isoformat() if latest.timestamp else None,
        }
        if latest
        else None,
        "averages": averages,
        "trend": trend,
        "risk_scores": {k: float(v) for k, v in risk_scores.items() if isinstance(v, (int, float))},
        "overall_risk": overall_risk,
        "blink_rate": float(latest_blink.blink_rate) if latest_blink else None,
        "posture": {
            "neck": float(latest_posture.neck_angle),
            "shoulder": float(latest_posture.shoulder_angle),
            "spine": float(latest_posture.spine_angle),
            "good": bool(latest_posture.is_good_posture),
        }
        if latest_posture
        else None,
        "appointments": [
            {
                "place_name": appointment.place_name,
                "place_kind": appointment.place_kind,
                "appointment_date": appointment.appointment_date,
                "appointment_time": appointment.appointment_time,
                "reason": appointment.reason,
                "status": appointment.status,
            }
            for appointment in upcoming_appointments
        ],
        "total_sessions": total_sessions,
        "exercises": [
            {
                "name": ex.get("name"),
                "category": ex.get("category"),
                "duration_minutes": ex.get("duration_minutes"),
            }
            for ex in exercises
        ],
    }


def _context_text(user: User, ctx: dict, language: str = "en") -> str:
    lines = [f"User name: {user.name}"]
    latest = ctx.get("latest")
    if latest:
        lines.append(
            "Latest analysis scores (0-100, higher is better): "
            f"overall {_fmt(latest['overall'])}, posture {_fmt(latest['posture'])}, "
            f"eye_blink {_fmt(latest['eye_blink'])}, disease_risk {_fmt(latest['disease_risk'])}; "
            f"duration {_fmt(latest['duration'])} min."
        )
    else:
        lines.append("No analysis sessions recorded yet.")
    if ctx.get("averages"):
        avg = ctx["averages"]
        lines.append(
            f"Average over last {avg['count']} sessions: overall {_fmt(avg['overall'])}, "
            f"posture {_fmt(avg['posture'])}, eye_blink {_fmt(avg['eye_blink'])}, "
            f"disease_risk {_fmt(avg['disease_risk'])}."
        )
    if ctx.get("trend"):
        trend = ctx["trend"]
        lines.append(
            f"Overall score trend: {trend['direction']} ({trend['delta']:+.1f} points)."
        )
    if ctx.get("risk_scores"):
        risk_parts = ", ".join(
            f"{localized_risk_label(language, key, RISK_LABELS.get(key, key)) if language != 'en' else RISK_LABELS.get(key, key)} {_fmt(val)}"
            for key, val in sorted(ctx["risk_scores"].items(), key=lambda item: -item[1])
        )
        lines.append(f"Latest disease risk scores (0-100, lower is better): {risk_parts}.")
    if ctx.get("overall_risk") is not None:
        lines.append(f"Overall disease risk score: {_fmt(ctx['overall_risk'])}.")
    if ctx.get("blink_rate") is not None:
        lines.append(f"Latest blink rate: {_fmt(ctx['blink_rate'])} blinks/min.")
    if ctx.get("posture"):
        p = ctx["posture"]
        lines.append(
            f"Latest posture angles: neck {_fmt(p['neck'])} deg, shoulder {_fmt(p['shoulder'])} deg, "
            f"spine {_fmt(p['spine'])} deg, good posture: {p['good']}."
        )
    if ctx.get("appointments"):
        appt_parts = "; ".join(
            f"{a['place_name']} on {a['appointment_date']} at {a['appointment_time']} ({a['status']}, {a['reason']})"
            for a in ctx["appointments"]
        )
        lines.append(f"Upcoming appointment requests: {appt_parts}.")
    else:
        lines.append("No upcoming appointment requests.")
    if ctx.get("exercises"):
        lines.append(
            "Recommended exercises: "
            + ", ".join(str(ex.get("name")) for ex in ctx["exercises"])
            + "."
        )
    lines.append(f"Total analysis sessions on record: {ctx.get('total_sessions', 0)}.")
    return "\n".join(lines)


def _system_prompt(context_text: str, language: str = "en") -> str:
    language_rule = ""
    if language != "en":
        lang_name = get_language_name(language)
        language_rule = (
            f"\n- LANGUAGE: You must write your entire reply in {lang_name} ({language}), "
            "even if the user writes in another language. Do not reply in English. Keep app "
            "page names such as Analysis, Consultation, Exercises, Reports, Compare as-is "
            "where helpful."
        )
    return (
        "You are ErgoGuard AI, an ergonomic health assistant inside the ErgoGuard app. "
        "Help the user understand their posture, eye-blink and disease-risk data, suggest "
        "practical ergonomic improvements and exercises, and guide them to the app's "
        "Consultation page when appropriate.\n\n"
        "Rules:\n"
        "- Be concise, friendly and practical. Use short paragraphs and bullet points.\n"
        "- Reference the user's data when relevant.\n"
        "- You are not a doctor: never diagnose or prescribe. For severe, persistent or "
        "worsening symptoms (numbness, weakness, severe pain, vision changes, dizziness), "
        "advise consulting a healthcare professional or emergency services.\n"
        "- Appointment requests in ErgoGuard are saved locally as pending until the provider "
        "confirms; never claim an appointment is confirmed.\n"
        "- Do not invent measurements; rely on the context below and say when data is missing."
        f"{language_rule}\n\n"
        f"USER CONTEXT:\n{context_text}"
    )


def _call_llm(
    message: str, history: list[ChatTurn], context_text: str, language: str = "en"
) -> str:
    messages: list[dict[str, str]] = [
        {"role": "system", "content": _system_prompt(context_text, language)}
    ]
    for turn in history[-10:]:
        messages.append({"role": turn.role, "content": turn.content[:4000]})
    messages.append({"role": "user", "content": message})

    payload = json.dumps(
        {
            "model": settings.AI_MODEL,
            "messages": messages,
            "temperature": 0.4,
            "max_tokens": 600,
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        settings.AI_API_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {settings.AI_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=settings.AI_TIMEOUT_SECONDS) as response:
        data = json.loads(response.read().decode("utf-8"))
    content = data["choices"][0]["message"]["content"]
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Empty response from AI provider")
    return content.strip()


def _classify(message: str) -> str:
    m = message.lower().strip()
    clean = re.sub(r"[^a-z\s]", "", m).strip()
    if clean in GREETINGS or (
        len(clean.split()) <= 3 and clean.split() and clean.split()[0] in {"hi", "hello", "hey", "yo"}
    ):
        return "greeting"
    if any(keyword in m for keyword in SYMPTOM_KEYWORDS):
        return "symptom"
    if any(keyword in m for keyword in APPOINTMENT_KEYWORDS):
        return "appointment"
    if any(keyword in m for keyword in RISK_KEYWORDS):
        return "risk"
    if any(keyword in m for keyword in EXERCISE_KEYWORDS):
        return "exercise"
    if any(keyword in m for keyword in EYE_KEYWORDS):
        return "eye"
    if any(keyword in m for keyword in POSTURE_KEYWORDS) or "posture" in m:
        return "posture"
    if any(keyword in m for keyword in PROGRESS_KEYWORDS):
        return "progress"
    if any(keyword in m for keyword in SUMMARY_KEYWORDS):
        return "summary"
    if any(keyword in m for keyword in SETUP_KEYWORDS):
        return "setup"
    if any(keyword in m for keyword in HELP_KEYWORDS):
        return "help"
    return "fallback"


def _suggestions_for(intent: str) -> list[str]:
    if intent == "summary":
        return ["What posture risks do I have?", "How is my progress?", "Suggest exercises for me"]
    if intent == "posture":
        return ["Tips for eye strain", "Suggest exercises for me", "How are my scores?"]
    if intent == "eye":
        return ["How are my scores?", "Suggest exercises for me", "Find a doctor nearby"]
    if intent == "risk":
        return ["Suggest exercises for me", "Do I need to see a doctor?", "How are my scores?"]
    if intent == "exercise":
        return ["How are my scores?", "Tips for eye strain", "Find a doctor nearby"]
    if intent == "appointment":
        return ["My appointments", "Do I need to see a doctor?", "How are my scores?"]
    if intent == "symptom":
        return ["Find a doctor nearby", "My appointments", "Suggest exercises for me"]
    if intent == "progress":
        return ["How are my scores?", "What posture risks do I have?", "Suggest exercises for me"]
    if intent == "setup":
        return ["Tips for eye strain", "Suggest exercises for me", "What posture risks do I have?"]
    return DEFAULT_SUGGESTIONS[:4]


def _no_data_hint() -> str:
    return (
        "I don't have any analysis data for you yet. Start a session on the **Analysis** page "
        "(allow camera access) and I'll be able to explain your posture, blink rate, and risk scores."
    )


def _reply_greeting(user: User, ctx: dict) -> str:
    first_name = (user.name or "there").split(" ")[0]
    text = (
        f"Hi {first_name}! I'm **ErgoGuard AI**, your ergonomic health assistant. "
        "I can explain your analysis scores, posture and eye-blink trends, risk scores, "
        "recommend exercises, and help with nearby consultations."
    )
    if ctx.get("latest"):
        latest = ctx["latest"]
        text += (
            f"\n\nYour latest overall score is **{_fmt(latest['overall'])} / 100** "
            f"(Grade {_grade(latest['overall'])})."
        )
    else:
        text += "\n\n" + _no_data_hint()
    return text


def _reply_summary(ctx: dict) -> str:
    latest = ctx.get("latest")
    if not latest:
        return _no_data_hint()
    overall = latest["overall"]
    text = (
        "**Latest analysis snapshot**\n"
        f"- **Overall score:** {_fmt(overall)} / 100 (Grade {_grade(overall)})\n"
        f"- **Posture:** {_fmt(latest['posture'])} / 100\n"
        f"- **Eye blink:** {_fmt(latest['eye_blink'])} / 100\n"
        f"- **Disease-risk safety score:** {_fmt(latest['disease_risk'])} / 100 (higher is better)\n"
        f"- **Session duration:** {_fmt(latest['duration'])} min"
    )
    avg = ctx.get("averages")
    if avg and avg["count"] > 1:
        text += (
            f"\n\nAcross your last **{avg['count']} sessions**, the average overall score is "
            f"**{_fmt(avg['overall'])}** (posture {_fmt(avg['posture'])}, "
            f"eye blink {_fmt(avg['eye_blink'])})."
        )
    trend = ctx.get("trend")
    if trend:
        if trend["direction"] == "improving":
            text += f"\n\nGood news — your overall score is **trending up** by {trend['delta']:+.1f} points."
        elif trend["direction"] == "declining":
            text += f"\n\nYour overall score is **trending down** by {trend['delta']:+.1f} points. Let's work on that — ask me for posture or setup tips."
        else:
            text += "\n\nYour overall score has been fairly **stable** recently."
    return text


def _reply_posture(ctx: dict) -> str:
    posture = ctx.get("posture")
    latest = ctx.get("latest")
    text = ""
    if posture:
        text += (
            "**Your latest posture angles**\n"
            f"- Neck: {_fmt(posture['neck'], 0)}° (target under 30°)\n"
            f"- Shoulders: {_fmt(posture['shoulder'], 0)}° (target under 25°)\n"
            f"- Spine: {_fmt(posture['spine'], 0)}° (target under 15°)\n"
            f"- Posture score: **{_fmt(latest['posture']) if latest else 'N/A'} / 100**\n\n"
        )
    elif latest:
        text += f"Your latest posture score is **{_fmt(latest['posture'])} / 100**.\n\n"
    else:
        text += _no_data_hint() + "\n\n"
    text += (
        "**Quick posture checklist**\n"
        "- Keep the top of your monitor at or slightly below eye level, about an arm's length away.\n"
        "- Sit with ears over shoulders, shoulders relaxed, and elbows around 90°.\n"
        "- Keep both feet flat on the floor and your lower back supported.\n"
        "- Take a 2-3 minute movement break every 30-45 minutes — avoid staying in one position.\n"
        "- Try the **Chin Tucks** and **Neck Tilts & Stretches** exercises in the Exercises page."
    )
    return text


def _reply_eye(ctx: dict) -> str:
    blink = ctx.get("blink_rate")
    latest = ctx.get("latest")
    text = ""
    if blink is not None:
        status = "below the typical 12-20 blinks/min range" if blink < 12 else "within the typical range" if blink <= 25 else "higher than typical"
        text += (
            f"Your latest blink rate is **{_fmt(blink)} blinks/min** — {status}.\n"
        )
        if latest:
            text += f"Your eye-blink score is **{_fmt(latest['eye_blink'])} / 100**.\n"
        text += "\n"
    else:
        text += _no_data_hint() + "\n\n"
    text += (
        "**Tips to reduce digital eye strain**\n"
        "- Follow the **20-20-20 rule**: every 20 minutes, look at something 20 feet away for 20 seconds.\n"
        "- Blink fully and consciously — many people blink less than half as often while staring at screens.\n"
        "- Keep your screen about 50-70 cm away, with the top slightly below eye level.\n"
        "- Reduce glare, match screen brightness to the room, and keep text size comfortable.\n"
        "- Try eye exercises in the **Exercises** page. If you have persistent dryness, pain, or vision changes, consult an eye doctor."
    )
    return text


def _reply_risk(ctx: dict) -> str:
    risk_scores = ctx.get("risk_scores") or {}
    if not risk_scores:
        return (
            _no_data_hint()
            + "\n\nOnce you have a session, I can explain your estimated risks for cervical spondylosis, "
            "carpal tunnel syndrome, text neck, scoliosis risk, and lower back pain."
        )
    ordered = sorted(risk_scores.items(), key=lambda item: -item[1])
    text = "**Latest disease-risk estimate** (0-100, lower is better):\n"
    for key, value in ordered:
        label = RISK_LABELS.get(key, key.replace("_", " ").title())
        level = "high" if value >= 60 else "moderate" if value >= 30 else "low"
        text += f"- **{label}:** {_fmt(value)} ({level})\n"
    if ctx.get("overall_risk") is not None:
        text += f"\n**Overall risk score:** {_fmt(ctx['overall_risk'])} / 100\n"
    top_key = ordered[0][0]
    if ordered[0][1] >= 30:
        tip = RISK_TIPS.get(top_key)
        if tip:
            text += f"\n**Focus area:** {tip}\n"
    if ctx.get("overall_risk") is not None and ctx["overall_risk"] >= 50:
        text += (
            "\nYour overall risk is elevated. Consider a professional consultation — open the "
            "**Consultation** page to find nearby doctors or hospitals."
        )
    text += (
        "\n\n*These are screening estimates from posture data, not a medical diagnosis. "
        "If you have ongoing pain or symptoms, please consult a healthcare professional.*"
    )
    return text


def _reply_exercise(ctx: dict) -> str:
    exercises = ctx.get("exercises") or []
    if not exercises:
        return (
            "I can suggest exercises once you complete an analysis session. Meanwhile, open the "
            "**Exercises** page to browse all guided sessions."
        )
    text = "**Exercises picked for you** based on your latest analysis:\n"
    for ex in exercises:
        duration = ex.get("duration_minutes")
        duration_text = f"{_fmt(duration, 0)} min" if duration is not None else "guided"
        text += f"- **{ex.get('name')}** — {duration_text} ({str(ex.get('category', 'general')).title()})\n"
    text += (
        "\nOpen the **Exercises** page and select an exercise to start a guided session. "
        "Move slowly, stop if you feel sharp pain, and be consistent — short breaks every hour help more than one long session."
    )
    return text


def _reply_appointment(ctx: dict) -> str:
    appointments = ctx.get("appointments") or []
    if appointments:
        text = "**Your upcoming appointment requests**\n"
        for appt in appointments:
            text += (
                f"- **{appt['place_name']}** — {appt['appointment_date']} at {appt['appointment_time']} "
                f"({appt['status']}, {appt['reason']})\n"
            )
        text += (
            "\nThese are saved as requests and stay **pending** until the provider confirms. "
            "Please call the hospital/clinic to confirm your slot. You can manage or cancel them on the "
            "**Consultation** page."
        )
        return text
    return (
        "You don't have any upcoming appointment requests yet.\n\n"
        "To request one: open the **Consultation** page, share your location or search by city, "
        "choose a nearby hospital, clinic, or doctor, and click **Book Appointment**. "
        "Remember, ErgoGuard saves it as a request — call the provider to confirm the slot."
    )


def _reply_progress(ctx: dict) -> str:
    avg = ctx.get("averages")
    if not avg:
        return _no_data_hint()
    text = (
        f"You have **{ctx.get('total_sessions', 0)}** analysis session(s) on record.\n"
        f"Over your last {avg['count']} sessions, averages are: "
        f"overall **{_fmt(avg['overall'])}**, posture {_fmt(avg['posture'])}, "
        f"eye blink {_fmt(avg['eye_blink'])}, disease-risk safety {_fmt(avg['disease_risk'])}.\n"
    )
    trend = ctx.get("trend")
    if trend:
        if trend["direction"] == "improving":
            text += f"\nYour overall score is **improving** ({trend['delta']:+.1f} points). Keep it up!"
        elif trend["direction"] == "declining":
            text += f"\nYour overall score has **dipped** ({trend['delta']:+.1f} points). Try shorter, more frequent posture breaks and check your workstation setup."
        else:
            text += "\nYour recent scores are **stable**. Small consistent habits — breaks, screen height, blinking — can push you higher."
    else:
        text += "\nComplete at least 4 sessions to see a reliable trend. You can compare any two sessions on the **Compare** page and download a PDF on the **Reports** page."
    return text


def _reply_setup() -> str:
    return (
        "**Ergonomic workstation setup**\n"
        "- **Monitor:** top of the screen at or slightly below eye level, about an arm's length away.\n"
        "- **Chair:** seat height so feet rest flat, knees around 90°, lower back supported.\n"
        "- **Keyboard & mouse:** elbows near 90°, wrists neutral (not bent up/down), mouse close to the keyboard.\n"
        "- **Laptop:** use a stand or stack of books to raise the screen and an external keyboard/mouse.\n"
        "- **Lighting:** avoid bright glare behind the screen; use soft, even light.\n"
        "- **Breaks:** stand and move for 2-3 minutes every 30-45 minutes; alternate sitting and standing if possible.\n\n"
        "Ask me for **posture tips** or **eye strain tips** for more detail."
    )


def _reply_symptom(ctx: dict) -> str:
    latest = ctx.get("latest")
    risk_note = ""
    if latest:
        risk_note = f"\n\nFor reference, your latest analysis shows posture {_fmt(latest['posture'])}/100 and eye-blink {_fmt(latest['eye_blink'])}/100."
    return (
        "I'm not a doctor, so I can't diagnose or prescribe treatment. "
        "Here's general ergonomic guidance for discomfort:\n"
        "- Take a break from the aggravating activity and change position gently.\n"
        "- Apply the **20-20-20 rule** for eye strain and blink fully.\n"
        "- Keep your screen at eye level, wrists neutral, and feet flat; avoid slouching.\n"
        "- Try gentle stretches from the **Exercises** page only if they don't increase pain.\n\n"
        "**Please seek medical care promptly** if you have numbness, tingling, weakness, severe or worsening pain, "
        "sudden vision changes, dizziness, or symptoms after an injury — or if pain persists for more than a few days. "
        "Open the **Consultation** page to find a nearby doctor or hospital."
        + risk_note
    )


def _reply_help() -> str:
    return (
        "I'm **ErgoGuard AI**. I can help you with:\n"
        "- Explaining your latest scores and progress trends\n"
        "- Posture, eye-blink, and workstation setup tips\n"
        "- Explaining your disease-risk estimates\n"
        "- Recommending exercises from the Exercises page\n"
        "- Finding nearby care and managing appointment requests on the Consultation page\n\n"
        "Try one of the suggested prompts below, or ask anything about ergonomic health."
    )


def _reply_fallback() -> str:
    return (
        "I'm not sure I understood that. I can help with your analysis scores, posture, eye strain, "
        "risk estimates, exercises, workstation setup, and nearby consultations.\n\n"
        "Try asking:\n"
        "- \"How are my scores?\"\n"
        "- \"What posture risks do I have?\"\n"
        "- \"Suggest exercises for me\"\n"
        "- \"Find a doctor nearby\""
    )


def _builtin_reply(message: str, user: User, ctx: dict) -> tuple[str, str]:
    intent = _classify(message)
    if intent == "greeting":
        reply = _reply_greeting(user, ctx)
    elif intent == "summary":
        reply = _reply_summary(ctx)
    elif intent == "posture":
        reply = _reply_posture(ctx)
    elif intent == "eye":
        reply = _reply_eye(ctx)
    elif intent == "risk":
        reply = _reply_risk(ctx)
    elif intent == "exercise":
        reply = _reply_exercise(ctx)
    elif intent == "appointment":
        reply = _reply_appointment(ctx)
    elif intent == "progress":
        reply = _reply_progress(ctx)
    elif intent == "setup":
        reply = _reply_setup()
    elif intent == "symptom":
        reply = _reply_symptom(ctx)
    elif intent == "help":
        reply = _reply_help()
    else:
        reply = _reply_fallback()
    return reply, intent


@router.post("/chat")
async def assistant_chat(
    request: ChatRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    message = request.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    ctx = await _gather_context(user, db)
    reply: str | None = None
    provider = "builtin"

    language = request.language

    privacy = await db.get(PrivacySettings, user.id)
    ai_allowed = privacy.allow_ai_processing if privacy else True

    if settings.AI_API_KEY and ai_allowed:
        try:
            provider_reply = await asyncio.to_thread(
                _call_llm,
                message,
                request.history,
                _context_text(user, ctx, language),
                language,
            )
            if provider_reply:
                reply = provider_reply
                provider = "ai"
        except Exception:
            reply = None
            provider = "builtin"

    if reply:
        suggestions = (
            DEFAULT_SUGGESTIONS[:4]
            if language == "en"
            else get_localized_suggestions(language, "ai")
        )
        intent = "ai"
    elif language == "en":
        reply, intent = _builtin_reply(message, user, ctx)
        suggestions = _suggestions_for(intent)
    else:
        intent = classify_localized(language, message) or _classify(message)
        reply = build_localized_reply(language, intent, user.name or "", ctx)
        suggestions = get_localized_suggestions(language, intent)

    return {
        "reply": reply,
        "suggestions": suggestions,
        "provider": provider,
        "intent": intent,
    }
