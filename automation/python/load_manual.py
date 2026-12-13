"""Load manually transcribed official facts (data/sources/manual/facts.csv) into the DB.

Usage: python automation/python/load_manual.py
Rows stay 'unverified' until the AI PM confirms them in the UI.
"""
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402

CSV = db.ROOT / "data" / "sources" / "manual" / "facts.csv"
MODELS = {  # model entities referenced by pricing rows: id -> (name, developer)
    "md:gpt-6.2-sol": ("GPT-6.2 Sol", "co:openai"),
    "md:claude-fable-5.2": ("Claude Fable 5.2", "co:anthropic"),
    "md:claude-opus-5.5": ("Claude Opus 5.5", "co:anthropic"),
    "md:claude-sonnet-5.5": ("Claude Sonnet 5.5", "co:anthropic"),
}


def load(con, path=CSV):
    for mid, (name, dev) in MODELS.items():
        con.execute("INSERT OR IGNORE INTO entity (id, kind, name) VALUES (?, 'model', ?)", (mid, name))
        con.execute("INSERT OR IGNORE INTO relation (from_id, to_id, type, context) VALUES (?, ?, 'developed_by', '')", (mid, dev))
    n = 0
    with open(path, encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            cur = con.execute("""
                INSERT INTO record (entity_id, category, source_url, period, published_at, original_value,
                                    normalized_value, unit, currency, evidence_class, layer, confidence, methodology, limitations)
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'raw', 'high', ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM record WHERE entity_id=? AND category=? AND period=? AND source_url=?)""",
                (r["entity_id"], r["category"], r["source_url"], r["period"], r["published_at"] or None,
                 r["original_value"], float(r["normalized_value"]) if r["normalized_value"] else None,
                 r["unit"] or None, r["currency"] or None, r["evidence_class"],
                 f"Transcribed by Claude Code from official page on 2026-12-13. Quote: {r['quote']}",
                 r["limitations"] or None,
                 r["entity_id"], r["category"], r["period"], r["source_url"]))
            n += cur.rowcount
    con.commit()
    return n


if __name__ == "__main__":
    print("inserted", load(db.connect()))
