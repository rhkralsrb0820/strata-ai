"""SEC EDGAR fetcher. Fair Access: declared User-Agent, max 5 req/s (SEC allows 10).

Usage: python automation/python/sec.py <sec.gov url> <output file>
"""
import os
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MIN_INTERVAL = 1 / 5  # 5 requests per second
_last = 0.0


def user_agent() -> str:
    ua = os.environ.get("SEC_USER_AGENT")
    env = ROOT / ".env"
    if not ua and env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.startswith("SEC_USER_AGENT="):
                ua = line.split("=", 1)[1].strip()
    if not ua or "YOUR " in ua or "@" not in ua:
        sys.exit("SEC_USER_AGENT not set: fill .env as 'STRATA AI <English name> <email>'")
    return " ".join(ua.replace("[", " ").replace("]", " ").split())


def get(url: str) -> bytes:
    # ponytail: per-process throttle; a shared lock file if collectors ever run in parallel
    global _last
    wait = _last + MIN_INTERVAL - time.monotonic()
    if wait > 0:
        time.sleep(wait)
    _last = time.monotonic()
    req = urllib.request.Request(url, headers={"User-Agent": user_agent(), "Accept-Encoding": "identity"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


if __name__ == "__main__":
    url, out = sys.argv[1], Path(sys.argv[2])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(get(url))
    print(f"saved {out} ({out.stat().st_size:,} bytes)")
