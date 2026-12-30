import asyncio
import json
import math
import time
import urllib.parse
import urllib.request
from typing import Any

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/api/consultation", tags=["consultation"])

_OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
_NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
_NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"
_USER_AGENT = "ErgoGuard/2.0 (ergonomic health monitoring system)"
_CACHE_TTL_SECONDS = 300
_MAX_RESULTS = 80
_cache: dict[str, tuple[float, dict[str, Any]]] = {}

_ALLOWED_CARE_TYPES = {"all", "hospital", "clinic", "doctor"}


def _get_cached(key: str) -> dict[str, Any] | None:
    entry = _cache.get(key)
    if not entry:
        return None
    cached_at, value = entry
    if time.time() - cached_at > _CACHE_TTL_SECONDS:
        _cache.pop(key, None)
        return None
    return value


def _set_cached(key: str, value: dict[str, Any]) -> None:
    if len(_cache) > 200:
        _cache.clear()
    _cache[key] = (time.time(), value)


def _http_request(url: str, payload: bytes | None = None, timeout: int = 25) -> Any:
    headers = {
        "User-Agent": _USER_AGENT,
        "Accept": "application/json",
    }
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
        data = payload
    request = urllib.request.Request(
        url,
        data=data,
        headers=headers,
        method="POST" if data is not None else "GET",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def _query_overpass(query: str) -> dict[str, Any]:
    payload = urllib.parse.urlencode({"data": query}).encode("utf-8")
    last_error: Exception | None = None
    for endpoint in _OVERPASS_ENDPOINTS:
        try:
            result = _http_request(endpoint, payload=payload, timeout=30)
            if isinstance(result, dict):
                return result
        except Exception as exc:
            last_error = exc
    raise last_error or RuntimeError("Overpass request failed")


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius_km = 6371.0088
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    return 2 * earth_radius_km * math.asin(min(1.0, math.sqrt(a)))


def _build_overpass_query(lat: float, lon: float, radius: int, care_type: str) -> str:
    selectors: list[str] = []
    if care_type in ("all", "hospital"):
        selectors.append(f'nwr["amenity"="hospital"](around:{radius},{lat},{lon});')
        selectors.append(f'nwr["healthcare"="hospital"](around:{radius},{lat},{lon});')
    if care_type in ("all", "clinic"):
        selectors.append(f'nwr["amenity"="clinic"](around:{radius},{lat},{lon});')
        selectors.append(f'nwr["healthcare"="clinic"](around:{radius},{lat},{lon});')
    if care_type in ("all", "doctor"):
        selectors.append(f'nwr["amenity"="doctors"](around:{radius},{lat},{lon});')
        selectors.append(f'nwr["healthcare"="doctor"](around:{radius},{lat},{lon});')
        selectors.append(f'nwr["healthcare"="doctors"](around:{radius},{lat},{lon});')
    body = "\n  ".join(selectors)
    return f"[out:json][timeout:25];\n(\n  {body}\n);\nout center;"


def _infer_kind(tags: dict[str, Any]) -> str:
    amenity = (tags.get("amenity") or "").lower()
    healthcare = (tags.get("healthcare") or "").lower()
    if amenity == "hospital" or healthcare == "hospital":
        return "hospital"
    if amenity == "doctors" or healthcare in ("doctor", "doctors"):
        return "doctor"
    return "clinic"


def _element_coords(element: dict[str, Any]) -> tuple[float, float] | None:
    if element.get("type") == "node":
        lat, lon = element.get("lat"), element.get("lon")
    else:
        center = element.get("center") or {}
        lat, lon = center.get("lat"), center.get("lon")
    if lat is None or lon is None:
        return None
    try:
        return float(lat), float(lon)
    except (TypeError, ValueError):
        return None


def _clean_text(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    return cleaned or None


def _build_address(tags: dict[str, Any]) -> str | None:
    full = _clean_text(tags.get("addr:full"))
    if full:
        return full
    street = " ".join(
        part
        for part in (
            _clean_text(tags.get("addr:housenumber")),
            _clean_text(tags.get("addr:street")),
        )
        if part
    )
    parts = [
        street or None,
        _clean_text(tags.get("addr:suburb")) or _clean_text(tags.get("addr:district")),
        _clean_text(tags.get("addr:city")) or _clean_text(tags.get("addr:town")),
        _clean_text(tags.get("addr:state")),
        _clean_text(tags.get("addr:postcode")),
    ]
    address = ", ".join(part for part in parts if part)
    return address or None


def _normalize_specialty(value: str | None) -> str | None:
    if not value:
        return None
    cleaned = value.replace("_", " ").replace(";", ", ")
    return cleaned.strip() or None


def _normalize_place(element: dict[str, Any], origin_lat: float, origin_lon: float) -> dict[str, Any] | None:
    tags = element.get("tags") or {}
    name = (
        _clean_text(tags.get("name"))
        or _clean_text(tags.get("name:en"))
        or _clean_text(tags.get("operator"))
    )
    if not name:
        return None
    coords = _element_coords(element)
    if not coords:
        return None
    lat, lon = coords
    distance_km = round(_haversine_km(origin_lat, origin_lon, lat, lon), 2)
    kind = _infer_kind(tags)
    phone = (
        _clean_text(tags.get("phone"))
        or _clean_text(tags.get("contact:phone"))
        or _clean_text(tags.get("contact:mobile"))
        or _clean_text(tags.get("mobile"))
    )
    website = (
        _clean_text(tags.get("website"))
        or _clean_text(tags.get("contact:website"))
        or _clean_text(tags.get("url"))
    )
    if website and not website.startswith(("http://", "https://")):
        website = f"https://{website}"
    specialty = _normalize_specialty(
        _clean_text(tags.get("healthcare:speciality"))
        or _clean_text(tags.get("speciality"))
        or _clean_text(tags.get("medical_system"))
    )
    element_type = element.get("type", "node")
    element_id = element.get("id")
    return {
        "id": f"{element_type}/{element_id}",
        "name": name,
        "kind": kind,
        "specialty": specialty,
        "address": _build_address(tags),
        "phone": phone,
        "website": website,
        "opening_hours": _clean_text(tags.get("opening_hours")),
        "emergency": (tags.get("emergency") or "").lower() == "yes",
        "operator": _clean_text(tags.get("operator")),
        "lat": lat,
        "lon": lon,
        "distance_km": distance_km,
        "maps_url": f"https://www.google.com/maps/search/?api=1&query={lat},{lon}",
        "directions_url": f"https://www.google.com/maps/dir/?api=1&destination={lat},{lon}",
        "osm_url": f"https://www.openstreetmap.org/{element_type}/{element_id}",
    }


@router.get("/nearby")
async def nearby_care(
    lat: float = Query(..., ge=-90, le=90, description="Latitude of the user"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude of the user"),
    radius: int = Query(5000, ge=500, le=25000, description="Search radius in meters"),
    care_type: str = Query("all", description="Filter by type: all, hospital, clinic, doctor"),
):
    normalized_type = care_type.lower().strip()
    if normalized_type.endswith("s"):
        normalized_type = normalized_type[:-1]
    if normalized_type not in _ALLOWED_CARE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="care_type must be one of: all, hospital, clinic, doctor",
        )

    cache_key = f"nearby:{round(lat, 4)}:{round(lon, 4)}:{radius}:{normalized_type}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return {**cached, "cached": True}

    query = _build_overpass_query(lat, lon, radius, normalized_type)
    try:
        raw = await asyncio.to_thread(_query_overpass, query)
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to reach the OpenStreetMap directory right now. Please try again in a moment.",
        )

    elements = raw.get("elements", []) if isinstance(raw, dict) else []
    results: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    seen_places: set[tuple[str, float, float]] = set()
    for element in elements:
        if not isinstance(element, dict):
            continue
        place = _normalize_place(element, lat, lon)
        if not place:
            continue
        if normalized_type != "all" and place["kind"] != normalized_type:
            continue
        place_key = (place["name"].lower(), round(place["lat"], 3), round(place["lon"], 3))
        if place["id"] in seen_ids or place_key in seen_places:
            continue
        seen_ids.add(place["id"])
        seen_places.add(place_key)
        results.append(place)

    results.sort(key=lambda item: item["distance_km"])
    results = results[:_MAX_RESULTS]

    response = {
        "location": {"lat": lat, "lon": lon},
        "radius_m": radius,
        "care_type": normalized_type,
        "results": results,
        "count": len(results),
        "source": "OpenStreetMap",
        "attribution": "© OpenStreetMap contributors",
        "cached": False,
        "disclaimer": (
            "Directory data comes from OpenStreetMap and may be incomplete or outdated. "
            "Call ahead to confirm availability and timings. In an emergency, contact your "
            "local emergency services immediately."
        ),
    }
    _set_cached(cache_key, response)
    return response


@router.get("/geocode")
async def geocode_location(q: str = Query(..., min_length=2, max_length=200)):
    query_text = q.strip()
    if len(query_text) < 2:
        raise HTTPException(status_code=400, detail="Please enter at least 2 characters")

    cache_key = f"geocode:{query_text.lower()}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return cached

    params = urllib.parse.urlencode(
        {"q": query_text, "format": "jsonv2", "limit": 5, "addressdetails": 0}
    )
    try:
        data = await asyncio.to_thread(
            _http_request, f"{_NOMINATIM_SEARCH_URL}?{params}", None, 15
        )
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to look up that location right now. Please try again or use your current location.",
        )

    results: list[dict[str, Any]] = []
    for item in data if isinstance(data, list) else []:
        try:
            results.append(
                {
                    "display_name": item.get("display_name"),
                    "lat": float(item["lat"]),
                    "lon": float(item["lon"]),
                    "type": item.get("type"),
                }
            )
        except (KeyError, TypeError, ValueError):
            continue

    response = {"query": query_text, "results": results, "count": len(results)}
    _set_cached(cache_key, response)
    return response


@router.get("/reverse")
async def reverse_geocode(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
):
    cache_key = f"reverse:{round(lat, 4)}:{round(lon, 4)}"
    cached = _get_cached(cache_key)
    if cached is not None:
        return cached

    fallback_label = f"{lat:.4f}, {lon:.4f}"
    params = urllib.parse.urlencode(
        {"lat": lat, "lon": lon, "format": "jsonv2", "zoom": 14, "addressdetails": 1}
    )
    try:
        data = await asyncio.to_thread(
            _http_request, f"{_NOMINATIM_REVERSE_URL}?{params}", None, 15
        )
    except Exception:
        return {
            "label": fallback_label,
            "display_name": fallback_label,
            "lat": lat,
            "lon": lon,
        }

    address = data.get("address") if isinstance(data, dict) else None
    label = None
    if isinstance(address, dict):
        parts = [
            address.get("suburb")
            or address.get("neighbourhood")
            or address.get("village")
            or address.get("town"),
            address.get("city") or address.get("municipality"),
            address.get("state"),
            address.get("postcode"),
        ]
        deduped = list(dict.fromkeys(part for part in parts if part))
        label = ", ".join(deduped) or None
    if not label and isinstance(data, dict):
        label = _clean_text(data.get("display_name"))
    response = {
        "label": label or fallback_label,
        "display_name": (data.get("display_name") if isinstance(data, dict) else None)
        or fallback_label,
        "lat": lat,
        "lon": lon,
    }
    _set_cached(cache_key, response)
    return response
