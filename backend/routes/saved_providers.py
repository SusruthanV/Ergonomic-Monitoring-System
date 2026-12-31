from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import SavedCareProvider, User, get_session
from routes.auth import get_current_user

router = APIRouter(
    prefix="/api/consultation/saved-providers",
    tags=["consultation"],
)

_ALLOWED_KINDS = {"hospital", "clinic", "doctor"}
_MAX_SAVED_PROVIDERS = 200


class SavedCareProviderCreate(BaseModel):
    place_id: str = Field(..., min_length=1, max_length=128)
    name: str = Field(..., min_length=1, max_length=255)
    kind: str = Field("clinic", max_length=32)
    specialty: str | None = Field(None, max_length=255)
    address: str | None = Field(None, max_length=500)
    phone: str | None = Field(None, max_length=64)
    website: str | None = Field(None, max_length=500)
    opening_hours: str | None = Field(None, max_length=255)
    emergency: bool = False
    operator: str | None = Field(None, max_length=255)
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


def _serialize(provider: SavedCareProvider) -> dict:
    maps_url = f"https://www.google.com/maps/search/?api=1&query={provider.lat},{provider.lon}"
    directions_url = (
        f"https://www.google.com/maps/dir/?api=1&destination={provider.lat},{provider.lon}"
    )
    return {
        "saved_id": provider.id,
        "id": provider.place_id,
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
        "maps_url": maps_url,
        "directions_url": directions_url,
        "osm_url": f"https://www.openstreetmap.org/{provider.place_id}",
        "saved_at": provider.created_at.isoformat() if provider.created_at else None,
    }


@router.get("")
async def list_saved_providers(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    result = await db.execute(
        select(SavedCareProvider)
        .where(SavedCareProvider.user_id == user.id)
        .order_by(SavedCareProvider.created_at.desc(), SavedCareProvider.id.desc())
    )
    providers = list(result.scalars().all())
    return {
        "providers": [_serialize(provider) for provider in providers],
        "count": len(providers),
    }


@router.post("")
async def save_care_provider(
    data: SavedCareProviderCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    kind = (data.kind or "clinic").lower().strip()
    if kind not in _ALLOWED_KINDS:
        kind = "clinic"

    place_id = data.place_id.strip()
    name = data.name.strip()
    if not place_id or not name:
        raise HTTPException(status_code=422, detail="Provider id and name are required")

    existing_result = await db.execute(
        select(SavedCareProvider).where(
            SavedCareProvider.user_id == user.id,
            SavedCareProvider.place_id == place_id,
        )
    )
    provider = existing_result.scalars().first()

    if provider is None:
        count_result = await db.execute(
            select(func.count())
            .select_from(SavedCareProvider)
            .where(SavedCareProvider.user_id == user.id)
        )
        if int(count_result.scalar() or 0) >= _MAX_SAVED_PROVIDERS:
            raise HTTPException(
                status_code=400,
                detail=f"You can save up to {_MAX_SAVED_PROVIDERS} care providers",
            )
        provider = SavedCareProvider(user_id=user.id, place_id=place_id)

    provider.name = name
    provider.kind = kind
    provider.specialty = _clean(data.specialty)
    provider.address = _clean(data.address)
    provider.phone = _clean(data.phone)
    provider.website = _clean(data.website)
    provider.opening_hours = _clean(data.opening_hours)
    provider.emergency = bool(data.emergency)
    provider.operator = _clean(data.operator)
    provider.lat = data.lat
    provider.lon = data.lon
    provider.created_at = datetime.utcnow()
    db.add(provider)
    await db.commit()
    await db.refresh(provider)
    return {"provider": _serialize(provider)}


@router.delete("/{provider_id}")
async def remove_saved_provider(
    provider_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    provider = await db.get(SavedCareProvider, provider_id)
    if provider is None or provider.user_id != user.id:
        raise HTTPException(status_code=404, detail="Saved care provider not found")
    await db.delete(provider)
    await db.commit()
    return {"message": "Saved care provider removed", "id": provider_id}
