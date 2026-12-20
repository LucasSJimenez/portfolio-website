"""In-memory sliding-window rate limiter keyed by client address (Req 8.7)."""

import math
import threading
import time
from collections import deque
from collections.abc import Callable

MAX_REQUESTS = 5
WINDOW_SECONDS = 600.0


class RateLimiter:
    def __init__(
        self,
        max_requests: int = MAX_REQUESTS,
        window_seconds: float = WINDOW_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._max = max_requests
        self._window = window_seconds
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def _prune(self, address: str, now: float) -> deque[float] | None:
        hits = self._hits.get(address)
        if hits is None:
            return None
        while hits and hits[0] <= now - self._window:
            hits.popleft()
        if not hits:
            del self._hits[address]
            return None
        return hits

    def allow(self, address: str) -> bool:
        """Record a request and return True if allowed; rejected requests are not recorded."""
        with self._lock:
            now = self._clock()
            hits = self._prune(address, now)
            if hits is not None and len(hits) >= self._max:
                return False
            if hits is None:
                hits = self._hits.setdefault(address, deque())
            hits.append(now)
            return True

    def retry_after(self, address: str) -> int:
        """Whole seconds until the next request is allowed (0 if allowed now)."""
        with self._lock:
            now = self._clock()
            hits = self._prune(address, now)
            if hits is None or len(hits) < self._max:
                return 0
            return max(1, math.ceil(hits[0] + self._window - now))
