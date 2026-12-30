from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import Appointment, User, get_session
from routes.auth import get_current_user

router = APIRouter(prefix="/api/consultation/appointments", tags=["consultation"])

_ALLOWED_KINDS = {"hospital", "clinic", "doctor"}
_MAX_ADVANCE_DAYS = 180


class AppointmentCreate(BaseModel):
    place_id: str = Field(..., min_length=1, max_length=128)
    place_name: str = Field(..., min_length=1, max_length=255)
    place_kind: str = Field("clinic", max_length=32)
    place_address: str | None = Field(None, max_length=500)
    place_phone: str | None = Field(None, max_length=64)
    place_lat: float = Field(..., ge=-90, le=90)
    place_lon: float = Field(..., ge=-180, le=180)
    appointment_date: date
    appointment_time: str = Field(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    reason: str = Field(..., min_length=1, max_length=100)
    notes: str | None = Field(None, max_length=1000)


def _serialize(appointment: Appointment) -> dict:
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
        "created_at": appointment.created_at.isoformat() if appointment.created_at else None,
        "updated_at": appointment.updated_at.isoformat() if appointment.updated_at else None,
    }


async def _get_owned_appointment(
    appointment_id: int, user: User, db: AsyncSession
) -> Appointment:
    appointment = await db.get(Appointment, appointment_id)
    if not appointment or appointment.user_id != user.id:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.get("")
async def list_appointments(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    result = await db.execute(
        select(Appointment)
        .where(Appointment.user_id == user.id)
        .order_by(Appointment.appointment_date.asc(), Appointment.appointment_time.asc())
    )
    appointments = result.scalars().all()
    return {
        "appointments": [_serialize(appointment) for appointment in appointments],
        "count": len(appointments),
    }


@router.post("", status_code=201)
async def create_appointment(
    data: AppointmentCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    today = date.today()
    if data.appointment_date < today:
        raise HTTPException(status_code=400, detail="Appointment date cannot be in the past")
    if data.appointment_date > today + timedelta(days=_MAX_ADVANCE_DAYS):
        raise HTTPException(
            status_code=400,
            detail=f"Appointments can be requested up to {_MAX_ADVANCE_DAYS} days in advance",
        )

    date_iso = data.appointment_date.isoformat()
    existing_result = await db.execute(
        select(Appointment).where(
            Appointment.user_id == user.id,
            Appointment.place_id == data.place_id,
            Appointment.appointment_date == date_iso,
            Appointment.appointment_time == data.appointment_time,
            Appointment.status.in_(["pending", "confirmed"]),
        )
    )
    if existing_result.scalars().first():
        raise HTTPException(
            status_code=409,
            detail="You already requested an appointment at this place for that date and time",
        )

    kind = (data.place_kind or "clinic").lower().strip()
    if kind not in _ALLOWED_KINDS:
        kind = "clinic"

    appointment = Appointment(
        user_id=user.id,
        place_id=data.place_id.strip(),
        place_name=data.place_name.strip(),
        place_kind=kind,
        place_address=data.place_address.strip() if data.place_address else None,
        place_phone=data.place_phone.strip() if data.place_phone else None,
        place_lat=data.place_lat,
        place_lon=data.place_lon,
        appointment_date=date_iso,
        appointment_time=data.appointment_time,
        reason=data.reason.strip(),
        notes=data.notes.strip() if data.notes and data.notes.strip() else None,
        status="pending",
    )
    db.add(appointment)
    await db.commit()
    await db.refresh(appointment)
    return {"appointment": _serialize(appointment)}


@router.patch("/{appointment_id}/cancel")
async def cancel_appointment(
    appointment_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    appointment = await _get_owned_appointment(appointment_id, user, db)
    if appointment.status == "completed":
        raise HTTPException(status_code=400, detail="Completed appointments cannot be cancelled")
    if appointment.status != "cancelled":
        appointment.status = "cancelled"
        appointment.updated_at = datetime.utcnow()
        await db.commit()
        await db.refresh(appointment)
    return {"appointment": _serialize(appointment)}


@router.delete("/{appointment_id}")
async def delete_appointment(
    appointment_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    appointment = await _get_owned_appointment(appointment_id, user, db)
    await db.delete(appointment)
    await db.commit()
    return {"message": "Appointment removed", "id": appointment_id}
