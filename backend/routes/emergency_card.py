import json
import re
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from database import EmergencyCard, User, get_session
from routes.auth import get_current_user

router = APIRouter(prefix="/api/emergency-card", tags=["consultation"])

_ALLOWED_BLOOD_GROUPS = {
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-",
}
_MAX_CONTACTS = 5
_DOB_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class EmergencyContact(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    relationship: str | None = Field(None, max_length=80)
    phone: str = Field(..., min_length=3, max_length=40)


class EmergencyCardUpdate(BaseModel):
    full_name: str | None = Field(None, max_length=255)
    blood_group: str | None = Field(None, max_length=16)
    date_of_birth: str | None = Field(None, max_length=10)
    allergies: str | None = Field(None, max_length=2000)
    medical_conditions: str | None = Field(None, max_length=2000)
    medications: str | None = Field(None, max_length=2000)
    emergency_contacts: list[EmergencyContact] = Field(default_factory=list)


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _load_contacts(row: EmergencyCard) -> list[dict]:
    try:
        parsed = json.loads(row.emergency_contacts or "[]")
    except (TypeError, ValueError):
        return []
    if not isinstance(parsed, list):
        return []
    contacts = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        name = _clean(item.get("name"))
        phone = _clean(item.get("phone"))
        if not name or not phone:
            continue
        contacts.append(
            {
                "name": name,
                "relationship": _clean(item.get("relationship")),
                "phone": phone,
            }
        )
    return contacts


def _serialize(row: EmergencyCard) -> dict:
    return {
        "full_name": row.full_name,
        "blood_group": row.blood_group,
        "date_of_birth": row.date_of_birth,
        "allergies": row.allergies,
        "medical_conditions": row.medical_conditions,
        "medications": row.medications,
        "emergency_contacts": _load_contacts(row),
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


def _empty_card(user: User) -> dict:
    return {
        "full_name": user.name,
        "blood_group": None,
        "date_of_birth": None,
        "allergies": None,
        "medical_conditions": None,
        "medications": None,
        "emergency_contacts": [],
        "updated_at": None,
    }


@router.get("")
async def get_emergency_card(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    row = await db.get(EmergencyCard, user.id)
    if row is None:
        return {"card": _empty_card(user)}
    return {"card": _serialize(row)}


@router.put("")
async def update_emergency_card(
    data: EmergencyCardUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    if len(data.emergency_contacts) > _MAX_CONTACTS:
        raise HTTPException(
            status_code=422,
            detail=f"You can save up to {_MAX_CONTACTS} emergency contacts",
        )

    blood_group = _clean(data.blood_group)
    if blood_group:
        blood_group = blood_group.upper()
        if blood_group not in _ALLOWED_BLOOD_GROUPS:
            raise HTTPException(status_code=422, detail="Invalid blood group")

    date_of_birth = _clean(data.date_of_birth)
    if date_of_birth:
        if not _DOB_PATTERN.match(date_of_birth):
            raise HTTPException(status_code=422, detail="Invalid date of birth format")
        try:
            parsed_dob = date.fromisoformat(date_of_birth)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid date of birth")
        if parsed_dob > date.today():
            raise HTTPException(status_code=422, detail="Date of birth cannot be in the future")

    contacts = []
    for contact in data.emergency_contacts:
        name = _clean(contact.name)
        phone = _clean(contact.phone)
        if not name or not phone:
            raise HTTPException(
                status_code=422, detail="Each emergency contact needs a name and phone"
            )
        contacts.append(
            {
                "name": name,
                "relationship": _clean(contact.relationship),
                "phone": phone,
            }
        )

    row = await db.get(EmergencyCard, user.id)
    if row is None:
        row = EmergencyCard(user_id=user.id)

    row.full_name = _clean(data.full_name)
    row.blood_group = blood_group
    row.date_of_birth = date_of_birth
    row.allergies = _clean(data.allergies)
    row.medical_conditions = _clean(data.medical_conditions)
    row.medications = _clean(data.medications)
    row.emergency_contacts = json.dumps(contacts)
    row.updated_at = datetime.utcnow()
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {"card": _serialize(row)}


@router.delete("")
async def delete_emergency_card(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    row = await db.get(EmergencyCard, user.id)
    if row is None:
        raise HTTPException(status_code=404, detail="Emergency card not found")
    await db.delete(row)
    await db.commit()
    return {"message": "Emergency card deleted"}
