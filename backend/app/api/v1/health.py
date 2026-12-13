from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_database_health
from app.core.redis import check_redis_health

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Service health check")
async def health_check() -> dict[str, object]:
    """Return service liveness and dependency health."""
    settings = get_settings()
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database": "connected" if check_database_health() else "unavailable",
        "redis": "connected" if check_redis_health() else "unavailable",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
