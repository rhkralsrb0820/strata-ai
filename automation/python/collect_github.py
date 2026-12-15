"""Collect public GitHub issues (stratified sample) and releases for the pilot products.

Usage: python automation/python/collect_github.py [issues|releases|all]
Auth: GITHUB_TOKEN env, else `gh auth token`. Writes data/raw/github/*.jsonl and loads database/strata.db.
"""
import json
import os
import random
import re
import subprocess
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw" / "github"
PERIOD = ("2026-09-01", "2026-11-30")
MONTHS = [("2026-09-01", "2026-09-30"), ("2026-10-01", "2026-10-31"), ("2026-11-01", "2026-11-30")]
PER_CELL = 20
SEED = 20261213
PRODUCTS = {  # entity id -> repo, VS Code label filter (comma = OR)
    "pr:codex": ("openai/codex", "extension"),
    "pr:claude-code": ("anthropics/claude-code", "area:vscode,platform:vscode,vscode"),
}

_MASKS = [
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"), "<email>"),
    (re.compile(r"\b(sk-[\w-]{10,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|xox[abp]-[\w-]{10,})"), "<secret>"),
    (re.compile(r"(?i)\b(bearer|api[_-]?key|token)(\s*[:=]\s*|\s+)[\w.\-]{16,}"), r"\1\2<secret>"),
    (re.compile(r"(?i)([A-Z]:[\\/]+Users[\\/]+)[^\\/\s\"'`]+"), r"\1<user>"),
    (re.compile(r"(/(?:Users|home)/)[^/\s\"'`]+"), r"\1<user>"),
    (re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b"), "<ip>"),
    (re.compile(r"(?<![\w/])@[A-Za-z0-9-]{1,39}\b"), "@<user>"),
]


def mask(text):
    if not text:
        return text
    for pat, rep in _MASKS:
        text = pat.sub(rep, text)
    return text


def token():
    return os.environ.get("GITHUB_TOKEN") or subprocess.run(
        ["gh", "auth", "token"], capture_output=True, text=True, check=True).stdout.strip()


def api(path, tok):
    req = urllib.request.Request("https://api.github.com/" + path, headers={
        "Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json", "User-Agent": "STRATA-AI"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (403, 429, 502, 503, 504) and attempt < 2:
                time.sleep(int(e.headers.get("Retry-After", 30)))
                continue
            raise


def search_all(q, tok):
    items, page = [], 1
    while True:
        time.sleep(2.1)  # search API: 30 req/min
        res = api(f"search/issues?q={q}&per_page=100&page={page}", tok)
        items += res["items"]
        if len(res["items"]) < 100 or len(items) >= 1000:
            return items, res["total_count"]
        page += 1


def collect_issues(tok, con, now):
    rows, manifest = [], []
    for pid, (repo, labels) in PRODUCTS.items():
        for start, end in MONTHS:
            q = f"repo:{repo}+is:issue+label:{labels}+created:{start}..{end}"
            items, total = search_all(q, tok)
            humans = [i for i in items if i["user"]["type"] != "Bot"]
            humans.sort(key=lambda i: i["number"])  # stable order before seeded sampling
            sample = random.Random(f"{SEED}:{pid}:{start}").sample(humans, min(PER_CELL, len(humans)))
            manifest.append({"product": pid, "month": start[:7], "population": total,
                             "fetched": len(items), "non_bot": len(humans), "sampled": len(sample)})
            for i in sample:
                rows.append({
                    "id": f"gh:{repo}#{i['number']}", "entity_id": pid, "source_url": i["html_url"],
                    "title": mask(i["title"]), "body": mask(i["body"]), "status": i["state"],
                    "state_reason": i.get("state_reason"), "labels": [l["name"] for l in i["labels"]],
                    "comments_count": i["comments"], "reactions": i["reactions"]["total_count"],
                    "created_at": i["created_at"], "updated_at": i["updated_at"], "collected_at": now,
                })
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / "issues.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
    (RAW / "issues-manifest.json").write_text(json.dumps(
        {"collected_at": now, "period": PERIOD, "seed": SEED, "per_cell": PER_CELL,
         "filters": {k: v[1] for k, v in PRODUCTS.items()}, "cells": manifest}, indent=2), encoding="utf-8")
    for r in rows:
        dup = "duplicate" if r["state_reason"] == "duplicate" or any("duplicate" in l.lower() for l in r["labels"]) else None
        # refresh source fields only; never overwrite human review
        con.execute("""
            INSERT INTO feedback (id, entity_id, source_url, title, body, status, labels, comments_count,
                                  reactions, created_at, updated_at, collected_at, dup_group)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET title=excluded.title, body=excluded.body, status=excluded.status,
              labels=excluded.labels, comments_count=excluded.comments_count, reactions=excluded.reactions,
              updated_at=excluded.updated_at, collected_at=excluded.collected_at,
              dup_group=COALESCE(feedback.dup_group, excluded.dup_group)""",
            (r["id"], r["entity_id"], r["source_url"], r["title"], r["body"], r["status"],
             json.dumps(r["labels"]), r["comments_count"], r["reactions"], r["created_at"],
             r["updated_at"], now, dup))
    con.commit()
    return manifest


def collect_releases(tok, con, now):
    rows = []
    for pid, (repo, _) in PRODUCTS.items():
        page = 1
        while True:
            batch = api(f"repos/{repo}/releases?per_page=50&page={page}", tok)
            for r in batch:
                d = r["published_at"] or ""
                if PERIOD[0] <= d[:10] <= PERIOD[1] and not r["prerelease"] and not r["draft"]:
                    rows.append({"entity_id": pid, "tag": r["tag_name"], "name": r["name"], "url": r["html_url"],
                                 "published_at": d, "body": r["body"], "collected_at": now})
            if not batch or min((r["published_at"] or "9")[:10] for r in batch) < PERIOD[0]:
                break
            page += 1
    RAW.mkdir(parents=True, exist_ok=True)
    (RAW / "releases.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
    src = {"pr:codex": "gh-codex", "pr:claude-code": "gh-claude-code"}
    new = 0
    for r in rows:
        new += con.execute("""
            INSERT INTO record (entity_id, category, source_id, source_url, published_at, collected_at,
                                original_value, evidence_class, layer, confidence, methodology)
            SELECT ?, 'release', ?, ?, ?, ?, ?, 'A', 'raw', 'high', 'GitHub Releases API, stable only (prerelease excluded)'
            WHERE NOT EXISTS (SELECT 1 FROM record WHERE category='release' AND source_url=?)""",
            (r["entity_id"], src[r["entity_id"]], r["url"], r["published_at"], now, r["tag"], r["url"])).rowcount
    con.commit()
    return {**{pid: sum(r["entity_id"] == pid for r in rows) for pid in PRODUCTS}, "new": new}


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    tok, con = token(), db.connect()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if what in ("issues", "all"):
        for c in collect_issues(tok, con, now):
            print(c)
    if what in ("releases", "all"):
        print("releases", collect_releases(tok, con, now))
