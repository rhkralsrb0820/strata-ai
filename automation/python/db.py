"""Create the SQLite database from schema + seed.

Usage: python automation/python/db.py init [path]   (default: database/strata.db, refuses to overwrite)
"""
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT = ROOT / "database" / "strata.db"


def connect(path=DEFAULT) -> sqlite3.Connection:
    con = sqlite3.connect(path)
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init(path=DEFAULT) -> sqlite3.Connection:
    path = Path(path)
    if path.exists():
        sys.exit(f"{path} exists; delete it first to re-initialise (edits would be lost)")
    con = connect(path)
    for f in ("schema.sql", "seed.sql"):
        con.executescript((ROOT / "database" / f).read_text(encoding="utf-8"))
    con.commit()
    return con


if __name__ == "__main__":
    if sys.argv[1:2] != ["init"]:
        sys.exit(__doc__)
    con = init(sys.argv[2] if len(sys.argv) > 2 else DEFAULT)
    for t in ("entity", "relation", "source", "record", "hypothesis", "criterion", "opportunity"):
        print(t, con.execute(f"SELECT count(*) FROM {t}").fetchone()[0])
