"""Slows down password guessing on the sign-in form.

Failed attempts are counted per email address and per network client over a
sliding window. Past the limit, sign-in answers 429 until the oldest failure
ages out. A successful sign-in clears the address's count.

Counts live in this process's memory, so each API worker keeps its own and
a restart forgets them. That is enough to stop a script from trying
thousands of passwords. A shop with several servers would move this to a
shared store such as Redis.
"""

import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status

from .config import get_settings


class LoginLimiter:
    def __init__(self) -> None:
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _window(self) -> float:
        return get_settings().login_window_minutes * 60

    def _prune(self, key: str, now: float) -> deque[float]:
        hits = self._failures[key]
        while hits and now - hits[0] >= self._window():
            hits.popleft()
        if not hits:
            self._failures.pop(key, None)
        return hits

    def check(self, email: str, client: str) -> None:
        """Raises 429 if this address or client has failed too often."""
        settings = get_settings()
        now = time.monotonic()
        limits = (("email:" + email, settings.login_attempts),
                  # A client gets more room than an address, since one office
                  # or phone network can carry several people signing in.
                  ("client:" + client, settings.login_attempts * 4))
        with self._lock:
            for key, limit in limits:
                hits = self._prune(key, now)
                if len(hits) >= limit:
                    wait = int(self._window() - (now - hits[0])) + 1
                    minutes = max(1, round(wait / 60))
                    raise HTTPException(
                        status.HTTP_429_TOO_MANY_REQUESTS,
                        f"Too many sign-in attempts. Try again in {minutes} "
                        f"minute{'s' if minutes != 1 else ''}.",
                        headers={"Retry-After": str(wait)},
                    )

    def failed(self, email: str, client: str) -> None:
        now = time.monotonic()
        with self._lock:
            self._failures["email:" + email].append(now)
            self._failures["client:" + client].append(now)

    def succeeded(self, email: str) -> None:
        with self._lock:
            self._failures.pop("email:" + email, None)

    def reset(self) -> None:
        with self._lock:
            self._failures.clear()


login_limiter = LoginLimiter()
