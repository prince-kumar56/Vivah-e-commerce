import time
from collections import defaultdict, deque

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings
from app.core.redis import get_redis_client

_memory_buckets: dict[str, deque[float]] = defaultdict(deque)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding-window rate limiter backed by Redis with in-memory fallback."""

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()
        if request.url.path in ("/health", f"{settings.API_V1_PREFIX}/health"):
            return await call_next(request)

        client_ip = (
            request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
            or (request.client.host if request.client else "unknown")
        )
        key = f"rl:{client_ip}"
        window = settings.RATE_LIMIT_WINDOW_SECONDS
        limit = settings.RATE_LIMIT_REQUESTS

        allowed = self._check_rate_limit(key, limit, window)
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "detail": "Too many requests. Please slow down and try again.",
                    "code": "rate_limit_exceeded",
                },
            )
        return await call_next(request)

    def _check_rate_limit(self, key: str, limit: int, window: int) -> bool:
        client = get_redis_client()
        if client is not None:
            try:
                current = client.incr(key)
                if current == 1:
                    client.expire(key, window)
                return int(current) <= limit
            except Exception:
                pass

        now = time.monotonic()
        bucket = _memory_buckets[key]
        while bucket and now - bucket[0] > window:
            bucket.popleft()
        if len(bucket) >= limit:
            return False
        bucket.append(now)
        return True
