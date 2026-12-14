"""T-001 Customer Voice classification: export issues for Codex, import + validate its result.

Usage:
  python automation/python/classify.py export   -> ai/tasks/T-001-input.jsonl (local only, git-ignored)
  python automation/python/classify.py import [--model M]  <- ai/results/T-001.json
    --model: model id confirmed by the codex exec log header, if the agent's self-report differs (both are kept).
Import never overwrites PM review (category_human / severity_human / review_status).
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402

TASK = "T-001"
INPUT = db.ROOT / "ai" / "tasks" / f"{TASK}-input.jsonl"
RESULT = db.ROOT / "ai" / "results" / f"{TASK}.json"
SCHEMA = db.ROOT / "ai" / "tasks" / f"{TASK}.schema.json"
_item = json.loads(SCHEMA.read_text(encoding="utf-8"))["properties"]["items"]["items"]["properties"]
CATEGORIES = {c for c in _item["category"]["enum"] if c}
HYPOTHESES = set(_item["hypotheses"]["items"]["enum"])
NEW_COLS = {"evidence_ai": "TEXT", "confidence_ai": "TEXT", "rationale_ai": "TEXT"}


def norm(s):
    return re.sub(r"\s+", " ", s or "").strip().lower()


def export(con):
    rows = con.execute("SELECT id, entity_id, created_at, labels, title, body FROM feedback ORDER BY id").fetchall()
    with open(INPUT, "w", encoding="utf-8", newline="\n") as f:
        for id_, ent, created, labels, title, body in rows:
            f.write(json.dumps({"id": id_, "product": ent, "created_at": created, "labels": json.loads(labels or "[]"),
                                "title": title, "body": body}, ensure_ascii=False) + "\n")
    return len(rows)


def check(item, issue):
    """Return list of problems; empty = accept."""
    p = []
    if item["insufficient_evidence"]:
        if item["category"] is not None or item["severity"] is not None:
            p.append("insufficient_evidence but category/severity set")
    else:
        if item["category"] not in CATEGORIES:
            p.append(f"bad category {item['category']!r}")
        if item["severity"] not in (1, 2, 3, 4):
            p.append(f"bad severity {item['severity']!r}")
    if not set(item["hypotheses"]) <= HYPOTHESES:
        p.append(f"bad hypotheses {item['hypotheses']}")
    if item["confidence"] not in ("high", "medium", "low"):
        p.append("bad confidence")
    q = norm(item["evidence_quote"])
    if len(q) < 10 or not (q in norm(issue[0]) or q in norm(issue[1])):  # verbatim (whitespace/case-insensitive)
        p.append("evidence_quote not verbatim in title/body")
    return p


def import_result(con, model=None):
    res = json.loads(RESULT.read_text(encoding="utf-8"))
    if model and model != res.get("model"):
        res["conditions"] = f"{res['conditions']} [model: codex exec log header = {model}; agent self-report = {res.get('model')}]"
        res["model"] = model
    for k in ("task_id", "agent", "model", "tool", "run_at", "conditions", "status", "items"):
        if k not in res:
            sys.exit(f"result missing {k}")
    if res["task_id"] != TASK:
        sys.exit(f"wrong task {res['task_id']}")
    have = {r[1] for r in con.execute("PRAGMA table_info(feedback)")}
    for c, t in NEW_COLS.items():
        if c not in have:
            con.execute(f"ALTER TABLE feedback ADD COLUMN {c} {t}")
    issues = {r[0]: (r[1], r[2]) for r in con.execute("SELECT id, title, body FROM feedback")}
    seen, rejected, accepted = set(), [], 0
    con.execute("INSERT OR REPLACE INTO analysis_run (id, agent, model, tool, run_at, conditions, status) VALUES (?,?,?,?,?,?,?)",
                (TASK, res["agent"], res["model"], res["tool"], res["run_at"], res["conditions"], res["status"]))
    for it in res["items"]:
        if it["id"] not in issues:
            rejected.append((it["id"], ["unknown id"]))
            continue
        if it["id"] in seen:
            rejected.append((it["id"], ["duplicate item"]))
            continue
        seen.add(it["id"])
        probs = check(it, issues[it["id"]])
        dup = it["duplicate_of"] if it["duplicate_of"] in issues and it["duplicate_of"] != it["id"] else None
        if probs:
            rejected.append((it["id"], probs))
            continue
        con.execute("""UPDATE feedback SET category_ai=?, severity_ai=?, hypothesis_ai=?, evidence_ai=?, confidence_ai=?,
                       rationale_ai=?, dup_group=?, analysis_run_id=? WHERE id=?""",
                    (it["category"], it["severity"], json.dumps(it["hypotheses"]), it["evidence_quote"], it["confidence"],
                     it["rationale"], dup, TASK, it["id"]))
        accepted += 1
    missing = sorted(set(issues) - seen)
    con.commit()
    return accepted, rejected, missing


if __name__ == "__main__":
    cmd = sys.argv[1:2]
    con = db.connect()
    if cmd == ["export"]:
        print("exported", export(con), "->", INPUT)
    elif cmd == ["import"]:
        model = sys.argv[sys.argv.index("--model") + 1] if "--model" in sys.argv else None
        acc, rej, miss = import_result(con, model)
        print("accepted", acc, "rejected", len(rej), "missing", len(miss))
        for r in rej:
            print("REJECTED", r)
        for m in miss:
            print("MISSING", m)
        sys.exit(1 if rej or miss else 0)
    else:
        sys.exit(__doc__)
