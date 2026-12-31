from .analysis import router as analysis_router
from .history import router as history_router
from .dashboard import router as dashboard_router
from .auth import router as auth_router
from .achievements import router as achievements_router
from .reports import router as reports_router
from .exercises import router as exercises_router
from .consultation import router as consultation_router
from .appointments import router as appointments_router
from .saved_providers import router as saved_providers_router
from .emergency_card import router as emergency_card_router
from .assistant import router as assistant_router
from .privacy import router as privacy_router

__all__ = [
    "analysis_router",
    "history_router",
    "dashboard_router",
    "auth_router",
    "achievements_router",
    "reports_router",
    "exercises_router",
    "consultation_router",
    "appointments_router",
    "saved_providers_router",
    "emergency_card_router",
    "assistant_router",
    "privacy_router",
]
