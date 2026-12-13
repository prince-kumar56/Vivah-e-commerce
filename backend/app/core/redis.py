import json
import logging
from typing import Any

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis_client: redis.Redis | None = None


def get_redis_client() -> redis.Redis | None:
    """Return a lazily initialized Redis client, or None if unavailable."""
    global _redis_client
    if _redis_client is not None:
        return _redis_client

    settings = get_settings()
    try:
        client = redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=1.5,
            socket_timeout=1.5,
        )
        client.ping()
        _redis_client = client
        return _redis_client
    except Exception as exc:
        logger.warning("Redis unavailable, continuing without cache: %s", exc)
        return None


def cache_get_json(key: str) -> Any | None:
    """Read and deserialize a JSON payload from Redis."""
    client = get_redis_client()
    if client is None:
        return None
    try:
        raw = client.get(key)
        return json.loads(raw) if raw else None
    except Exception as exc:
        logger.debug("Redis GET failed for key %s: %s", key, exc)
        return None


def cache_set_json(key: str, value: Any, ttl_seconds: int = 300) -> None:
    """Serialize and store a JSON payload in Redis with TTL."""
    client = get_redis_client()
    if client is None:
        return
    try:
        client.setex(key, ttl_seconds, json.dumps(value, default=str))
    except Exception as exc:
        logger.debug("Redis SET failed for key %s: %s", key, exc)


def cache_delete_prefix(prefix: str) -> None:
    """Invalidate cached keys matching a prefix."""
    client = get_redis_client()
    if client is None:
        return
    try:
        keys = list(client.scan_iter(match=f"{prefix}*", count=200))
        if keys:
            client.delete(*keys)
    except Exception as exc:
        logger.debug("Redis delete prefix failed for %s: %s", prefix, exc)


def check_redis_health() -> bool:
    """Check whether Redis is reachable."""
    client = get_redis_client()
    if client is None:
        return False
    try:
        return bool(client.ping())
    except Exception:
        return False
