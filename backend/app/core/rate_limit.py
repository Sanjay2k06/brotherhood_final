import asyncio
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple
from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """In-memory per-key sliding-window rate limiter with bounded memory cleanup."""

    def __init__(self) -> None:
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    async def hit(self, key: str, limit: int, window_seconds: int) -> Tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        async with self._lock:
            q = self._buckets[key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(q[0] + window_seconds - now))
                return False, retry_after
            q.append(now)
            # Prune stale keys periodically to prevent unbounded growth
            if len(self._buckets) > 5000:
                stale = [k for k, dq in self._buckets.items() if not dq or dq[-1] <= cutoff]
                for k in stale:
                    del self._buckets[k]
            return True, 0

    async def reset(self) -> None:
        async with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip(request: Request) -> str:
    # Prefer single-value edge headers when present; otherwise use rightmost proxy-appended IP
    for header in ("cf-connecting-ip", "true-client-ip", "x-real-ip"):
        val = request.headers.get(header)
        if val and val.strip():
            return val.strip()
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        hops = [p.strip() for p in forwarded.split(",") if p.strip()]
        if hops:
            return hops[-1]
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit(scope: str, limit: int, window_seconds: int):
    """FastAPI dependency enforcing an IP-scoped sliding-window rate limit."""

    async def _dependency(request: Request) -> None:
        client_ip = get_client_ip(request)
        allowed, retry_after = await rate_limiter.hit(
            f"{scope}:{client_ip}", limit=limit, window_seconds=window_seconds
        )
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please wait a moment before trying again.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency
