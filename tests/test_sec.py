import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
import sec  # noqa: E402


def test_throttle_max_5_per_second(monkeypatch):
    monkeypatch.setenv("SEC_USER_AGENT", "STRATA AI Test test@example.com")

    class Resp:
        def __enter__(self): return self
        def __exit__(self, *a): pass
        def read(self): return b"ok"

    monkeypatch.setattr(sec.urllib.request, "urlopen", lambda req, timeout: Resp())
    start = time.monotonic()
    for _ in range(6):
        sec.get("https://www.sec.gov/x")
    assert time.monotonic() - start >= 0.97  # 6 calls need 5 intervals of 0.2s (tolerance: Windows timer resolution)


def test_placeholder_rejected(monkeypatch):
    monkeypatch.setenv("SEC_USER_AGENT", "STRATA AI [YOUR ENGLISH NAME] [YOUR EMAIL]")
    try:
        sec.user_agent()
        assert False, "placeholder accepted"
    except SystemExit:
        pass
