import csv
import io
import json
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import (
    Appointment,
    DiseaseRiskRecord,
    EmergencyCard,
    EyeBlinkRecord,
    PostureRecord,
    PrivacySettings,
    SavedCareProvider,
    ScoreAggregate,
    User,
    UserAchievement,
    UserSession,
    get_session,
)
from routes.auth import get_current_user, verify_password

router = APIRouter(prefix="/api/privacy", tags=["privacy"])

EXPORT_VERSION = "1.0"


class PrivacySettingsUpdate(BaseModel):
    store_history: bool | None = None
    allow_ai_processing: bool | None = None
    data_retention_days: int | None = Field(None, ge=7, le=365)


class AccountDeleteRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=200)


def _iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None


def _serialize_settings(settings_row: PrivacySettings) -> dict:
    return {
        "store_history": settings_row.store_history,
        "allow_ai_processing": settings_row.allow_ai_processing,
        "data_retention_days": settings_row.data_retention_days,
        "updated_at": _iso(settings_row.updated_at),
    }


def _serialize_appointment(appointment: Appointment) -> dict:
    return {
        "id": appointment.id,
        "place_id": appointment.place_id,
        "place_name": appointment.place_name,
        "place_kind": appointment.place_kind,
        "place_address": appointment.place_address,
        "place_phone": appointment.place_phone,
        "place_lat": appointment.place_lat,
        "place_lon": appointment.place_lon,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.appointment_time,
        "reason": appointment.reason,
        "notes": appointment.notes,
        "status": appointment.status,
        "created_at": _iso(appointment.created_at),
        "updated_at": _iso(appointment.updated_at),
    }


def _serialize_saved_provider(provider: SavedCareProvider) -> dict:
    return {
        "saved_id": provider.id,
        "place_id": provider.place_id,
        "name": provider.name,
        "kind": provider.kind,
        "specialty": provider.specialty,
        "address": provider.address,
        "phone": provider.phone,
        "website": provider.website,
        "opening_hours": provider.opening_hours,
        "emergency": provider.emergency,
        "operator": provider.operator,
        "lat": provider.lat,
        "lon": provider.lon,
        "saved_at": _iso(provider.created_at),
    }


def _serialize_emergency_card(card: EmergencyCard) -> dict:
    try:
        contacts = json.loads(card.emergency_contacts or "[]")
    except (TypeError, ValueError):
        contacts = []
    if not isinstance(contacts, list):
        contacts = []
    return {
        "full_name": card.full_name,
        "blood_group": card.blood_group,
        "date_of_birth": card.date_of_birth,
        "allergies": card.allergies,
        "medical_conditions": card.medical_conditions,
        "medications": card.medications,
        "emergency_contacts": contacts,
        "updated_at": _iso(card.updated_at),
    }


async def _get_or_create_settings(
    db: AsyncSession, user_id: int
) -> PrivacySettings:
    row = await db.get(PrivacySettings, user_id)
    if row is None:
        row = PrivacySettings(
            user_id=user_id,
            store_history=True,
            allow_ai_processing=True,
            data_retention_days=90,
        )
        db.add(row)
        await db.commit()
        await db.refresh(row)
    return row


async def _delete_sessions(db: AsyncSession, session_ids: list[int]) -> None:
    if not session_ids:
        return
    for model in (PostureRecord, EyeBlinkRecord, DiseaseRiskRecord, ScoreAggregate):
        await db.execute(delete(model).where(model.session_id.in_(session_ids)))
    await db.execute(delete(UserSession).where(UserSession.id.in_(session_ids)))


async def _purge_expired_sessions(
    db: AsyncSession, user_id: int, retention_days: int
) -> int:
    created_before = datetime.utcnow() - timedelta(days=retention_days)
    result = await db.execute(
        select(UserSession.id).where(
            UserSession.user_id == user_id,
            UserSession.created_at < created_before,
        )
    )
    expired_ids = list(result.scalars().all())
    if not expired_ids:
        return 0
    await _delete_sessions(db, expired_ids)
    await db.commit()
    return len(expired_ids)


async def _counts(db: AsyncSession, user_id: int) -> dict:
    sessions = await db.execute(
        select(func.count()).select_from(UserSession).where(UserSession.user_id == user_id)
    )
    appointments = await db.execute(
        select(func.count()).select_from(Appointment).where(Appointment.user_id == user_id)
    )
    achievements = await db.execute(
        select(func.count())
        .select_from(UserAchievement)
        .where(UserAchievement.user_id == user_id)
    )
    saved_providers = await db.execute(
        select(func.count())
        .select_from(SavedCareProvider)
        .where(SavedCareProvider.user_id == user_id)
    )
    return {
        "sessions": int(sessions.scalar() or 0),
        "appointments": int(appointments.scalar() or 0),
        "achievements": int(achievements.scalar() or 0),
        "saved_providers": int(saved_providers.scalar() or 0),
    }


async def _build_export(db: AsyncSession, user: User) -> dict:
    settings_row = await _get_or_create_settings(db, user.id)
    await _purge_expired_sessions(db, user.id, settings_row.data_retention_days)

    appointments_result = await db.execute(
        select(Appointment)
        .where(Appointment.user_id == user.id)
        .order_by(Appointment.created_at.desc())
    )
    appointments = list(appointments_result.scalars().all())

    saved_providers_result = await db.execute(
        select(SavedCareProvider)
        .where(SavedCareProvider.user_id == user.id)
        .order_by(SavedCareProvider.created_at.desc())
    )
    saved_providers = list(saved_providers_result.scalars().all())

    emergency_card = await db.get(EmergencyCard, user.id)

    achievements_result = await db.execute(
        select(UserAchievement)
        .where(UserAchievement.user_id == user.id)
        .order_by(UserAchievement.earned_at.asc())
    )
    achievements = list(achievements_result.scalars().all())

    sessions_result = await db.execute(
        select(UserSession)
        .where(UserSession.user_id == user.id)
        .order_by(UserSession.created_at.desc())
    )
    sessions = list(sessions_result.scalars().all())

    sessions_data = []
    for session_row in sessions:
        posture_rows = (
            await db.execute(
                select(PostureRecord)
                .where(PostureRecord.session_id == session_row.id)
                .order_by(PostureRecord.timestamp.asc())
            )
        ).scalars().all()
        blink_rows = (
            await db.execute(
                select(EyeBlinkRecord)
                .where(EyeBlinkRecord.session_id == session_row.id)
                .order_by(EyeBlinkRecord.timestamp.asc())
            )
        ).scalars().all()
        risk_rows = (
            await db.execute(
                select(DiseaseRiskRecord)
                .where(DiseaseRiskRecord.session_id == session_row.id)
                .order_by(DiseaseRiskRecord.timestamp.asc())
            )
        ).scalars().all()
        score_rows = (
            await db.execute(
                select(ScoreAggregate)
                .where(ScoreAggregate.session_id == session_row.id)
                .order_by(ScoreAggregate.timestamp.asc())
            )
        ).scalars().all()

        sessions_data.append(
            {
                "id": session_row.id,
                "created_at": _iso(session_row.created_at),
                "ended_at": _iso(session_row.ended_at),
                "notes": session_row.notes,
                "scores": [
                    {
                        "timestamp": _iso(row.timestamp),
                        "overall_score": row.overall_score,
                        "posture_score": row.posture_score,
                        "eye_blink_score": row.eye_blink_score,
                        "disease_risk_score": row.disease_risk_score,
                        "session_duration_minutes": row.session_duration_minutes,
                    }
                    for row in score_rows
                ],
                "posture_records": [
                    {
                        "timestamp": _iso(row.timestamp),
                        "neck_angle": row.neck_angle,
                        "shoulder_angle": row.shoulder_angle,
                        "spine_angle": row.spine_angle,
                        "overall_posture_score": row.overall_posture_score,
                        "is_good_posture": row.is_good_posture,
                    }
                    for row in posture_rows
                ],
                "blink_records": [
                    {
                        "timestamp": _iso(row.timestamp),
                        "ear_value": row.ear_value,
                        "is_blink": row.is_blink,
                        "blink_rate": row.blink_rate,
                    }
                    for row in blink_rows
                ],
                "risk_records": [
                    {
                        "timestamp": _iso(row.timestamp),
                        "risk_scores": json.loads(row.risk_scores)
                        if isinstance(row.risk_scores, str)
                        else row.risk_scores,
                        "overall_risk_score": row.overall_risk_score,
                    }
                    for row in risk_rows
                ],
            }
        )

    return {
        "format_version": EXPORT_VERSION,
        "exported_at": datetime.utcnow().isoformat() + "Z",
        "profile": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "phone": user.phone,
            "is_verified": user.is_verified,
            "created_at": _iso(user.created_at),
        },
        "privacy_settings": _serialize_settings(settings_row),
        "appointments": [_serialize_appointment(a) for a in appointments],
        "saved_providers": [_serialize_saved_provider(p) for p in saved_providers],
        "emergency_card": (
            _serialize_emergency_card(emergency_card) if emergency_card else None
        ),
        "achievements": [
            {"badge_id": item.badge_id, "earned_at": _iso(item.earned_at)}
            for item in achievements
        ],
        "sessions": sessions_data,
    }


def _build_sessions_csv(payload: dict) -> str:
    buffer = io.StringIO(newline="")
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "session_id",
            "created_at",
            "ended_at",
            "duration_minutes",
            "overall_score",
            "posture_score",
            "eye_blink_score",
            "disease_risk_score",
            "notes",
        ]
    )
    for session_data in payload["sessions"]:
        scores = session_data.get("scores") or []
        latest_score = scores[-1] if scores else {}
        duration = sum(
            float(score.get("session_duration_minutes") or 0) for score in scores
        )
        writer.writerow(
            [
                session_data["id"],
                session_data.get("created_at") or "",
                session_data.get("ended_at") or "",
                round(duration, 2),
                latest_score.get("overall_score", ""),
                latest_score.get("posture_score", ""),
                latest_score.get("eye_blink_score", ""),
                latest_score.get("disease_risk_score", ""),
                (session_data.get("notes") or "").replace("\n", " "),
            ]
        )
    return buffer.getvalue()


@router.get("/settings")
async def get_privacy_settings(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    settings_row = await _get_or_create_settings(db, user.id)
    purged = await _purge_expired_sessions(
        db, user.id, settings_row.data_retention_days
    )
    return {
        "settings": _serialize_settings(settings_row),
        "counts": await _counts(db, user.id),
        "purged_sessions": purged,
    }


@router.put("/settings")
async def update_privacy_settings(
    data: PrivacySettingsUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    settings_row = await _get_or_create_settings(db, user.id)
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is not None:
            setattr(settings_row, field, value)
    settings_row.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(settings_row)

    purged = await _purge_expired_sessions(
        db, user.id, settings_row.data_retention_days
    )
    return {
        "settings": _serialize_settings(settings_row),
        "counts": await _counts(db, user.id),
        "purged_sessions": purged,
    }


@router.get("/export")
async def export_user_data(
    format: str = Query("json", pattern=r"^(json|csv)$"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    payload = await _build_export(db, user)
    stamp = datetime.utcnow().strftime("%Y%m%d-%H%M%S")

    if format == "csv":
        content = _build_sessions_csv(payload)
        return Response(
            content=content,
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f"attachment; filename=ergoguard-data-export-{stamp}.csv"
                )
            },
        )

    content = json.dumps(payload, indent=2, ensure_ascii=False)
    return Response(
        content=content,
        media_type="application/json",
        headers={
            "Content-Disposition": (
                f"attachment; filename=ergoguard-data-export-{stamp}.json"
            )
        },
    )


@router.delete("/data")
async def clear_user_data(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    session_result = await db.execute(
        select(UserSession.id).where(UserSession.user_id == user.id)
    )
    session_ids = list(session_result.scalars().all())
    await _delete_sessions(db, session_ids)

    appointment_result = await db.execute(
        delete(Appointment).where(Appointment.user_id == user.id)
    )
    saved_providers_result = await db.execute(
        delete(SavedCareProvider).where(SavedCareProvider.user_id == user.id)
    )
    emergency_card_result = await db.execute(
        delete(EmergencyCard).where(EmergencyCard.user_id == user.id)
    )
    achievement_result = await db.execute(
        delete(UserAchievement).where(UserAchievement.user_id == user.id)
    )
    await db.commit()

    return {
        "message": "All health data cleared",
        "deleted": {
            "sessions": len(session_ids),
            "appointments": int(appointment_result.rowcount or 0),
            "saved_providers": int(saved_providers_result.rowcount or 0),
            "emergency_card": int(emergency_card_result.rowcount or 0),
            "achievements": int(achievement_result.rowcount or 0),
        },
    }


@router.delete("/account")
async def delete_account(
    data: AccountDeleteRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    db_user = await db.get(User, user.id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if not verify_password(data.password, db_user.hashed_password):
        raise HTTPException(status_code=400, detail="Invalid password")

    session_result = await db.execute(
        select(UserSession.id).where(UserSession.user_id == user.id)
    )
    session_ids = list(session_result.scalars().all())
    await _delete_sessions(db, session_ids)
    await db.execute(delete(Appointment).where(Appointment.user_id == user.id))
    await db.execute(
        delete(SavedCareProvider).where(SavedCareProvider.user_id == user.id)
    )
    await db.execute(delete(EmergencyCard).where(EmergencyCard.user_id == user.id))
    await db.execute(
        delete(UserAchievement).where(UserAchievement.user_id == user.id)
    )
    await db.execute(
        delete(PrivacySettings).where(PrivacySettings.user_id == user.id)
    )
    await db.delete(db_user)
    await db.commit()

    return {
        "message": "Account and all associated data deleted",
        "deleted": {"sessions": len(session_ids)},
    }
