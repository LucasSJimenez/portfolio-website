from app.rate_limiter import RateLimiter


class FakeClock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


def test_allows_five_then_blocks() -> None:
    clock = FakeClock()
    limiter = RateLimiter(clock=clock)
    assert all(limiter.allow("a") for _ in range(5))
    assert not limiter.allow("a")


def test_addresses_are_independent() -> None:
    limiter = RateLimiter(clock=FakeClock())
    for _ in range(5):
        limiter.allow("a")
    assert limiter.allow("b")


def test_retry_after_and_recovery() -> None:
    clock = FakeClock()
    limiter = RateLimiter(clock=clock)
    assert limiter.retry_after("a") == 0
    for _ in range(5):
        limiter.allow("a")
        clock.now += 1
    assert limiter.retry_after("a") == 595
    clock.now += 594
    assert not limiter.allow("a")
    clock.now += 1
    assert limiter.retry_after("a") == 0
    assert limiter.allow("a")


def test_old_entries_are_pruned() -> None:
    clock = FakeClock()
    limiter = RateLimiter(clock=clock)
    limiter.allow("a")
    clock.now += 601
    assert limiter.retry_after("a") == 0
    assert "a" not in limiter._hits
