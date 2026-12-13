"""Feature comparison from official doc indexes (llms.txt): each cell = verbatim title + description of a doc page.

Usage: python automation/python/collect_features.py
A blank URL in features.csv means "no dedicated page found in the official index" -- NOT "unsupported".
"""
import csv
import re
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402

CSV = db.ROOT / "data" / "sources" / "manual" / "features.csv"
INDEX = {"pr:codex": "https://learn.chatgpt.com/llms.txt", "pr:claude-code": "https://code.claude.com/docs/llms.txt"}
AS_OF = "as-of 2026-12-13"


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "STRATA-AI"}), timeout=60).read().decode("utf-8")


def index_line(index_text, page_url):
    """'- [Title](page_url.md): description' -> 'Title: description' (first match)."""
    m = re.search(r"^- \[([^\]]+)\]\(" + re.escape(page_url) + r"\.md\):\s*(.+)$", index_text, re.M)
    return f"{m.group(1)}: {m.group(2).strip()}" if m else None


def collect(con):
    indexes = {pid: get(url) for pid, url in INDEX.items()}
    stored, missing = 0, []
    for row in csv.DictReader(open(CSV, encoding="utf-8", newline="")):
        for pid in INDEX:
            url = row[pid].strip()
            if not url:
                continue
            quote = index_line(indexes[pid], url)
            if not quote:
                missing.append((pid, row["key"], url))  # mapping no longer matches the official index
                continue
            cur = con.execute("""
                INSERT INTO record (entity_id, category, source_url, period, original_value, evidence_class, layer,
                                    confidence, methodology, limitations)
                SELECT ?, ?, ?, ?, 'documented', 'A', 'raw', 'high', ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM record WHERE entity_id=? AND category=? AND period=?)""",
                (pid, f"feature.{row['key']}", url, AS_OF,
                 f"Official doc index {INDEX[pid]}. Quote: {quote}",
                 "Documented = a dedicated official page exists; says nothing about quality, maturity or plan availability",
                 pid, f"feature.{row['key']}", AS_OF))
            stored += cur.rowcount
    con.commit()
    return stored, missing


if __name__ == "__main__":
    stored, missing = collect(db.connect())
    print("stored", stored)
    for m in missing:
        print("NOT IN INDEX:", m)
    sys.exit(1 if missing else 0)
