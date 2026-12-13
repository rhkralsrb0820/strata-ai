"""AI coding trend signals: arXiv papers + Hugging Face coder models (2026-09-01..2026-11-30).

Usage: python automation/python/collect_trends.py
Interest signals only: paper counts / likes are NOT market share or user counts.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw" / "trends"
START, END = "2026-09-01", "2026-11-30"
ARXIV_Q = ('(abs:"coding agent" OR abs:"code generation" OR abs:"software engineering agent" OR abs:"AI coding assistant")'
           f' AND submittedDate:[{START.replace("-", "")}0000 TO {END.replace("-", "")}2359]')
NS = {"a": "http://www.w3.org/2005/Atom"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "STRATA-AI"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def arxiv(max_results=100):
    url = "https://export.arxiv.org/api/query?" + urllib.parse.urlencode(
        {"search_query": ARXIV_Q, "sortBy": "submittedDate", "sortOrder": "descending", "max_results": max_results})
    root = ET.fromstring(get(url))
    total = int(root.find("{http://a9.com/-/spec/opensearch/1.1/}totalResults").text)
    rows = [{"title": re.sub(r"\s+", " ", e.find("a:title", NS).text).strip(),
             "url": e.find("a:id", NS).text, "published": e.find("a:published", NS).text,
             "categories": [c.get("term") for c in e.findall("a:category", NS)]}
            for e in root.findall("a:entry", NS)]
    return rows, total


def hf_models():
    time.sleep(3)
    data = json.loads(get("https://huggingface.co/api/models?search=coder&sort=likes&direction=-1&limit=500&full=false"))
    return [{"id": m["id"], "url": f"https://huggingface.co/{m['id']}", "created": m.get("createdAt", ""),
             "likes": m.get("likes"), "downloads": m.get("downloads")}
            for m in data if START <= (m.get("createdAt") or "")[:10] <= END]


def load(con, entity_free_rows, category, method, limits):
    for r in entity_free_rows:
        con.execute("""
            INSERT INTO record (category, source_url, published_at, original_value, normalized_value, unit,
                                evidence_class, layer, confidence, methodology, limitations)
            SELECT ?, ?, ?, ?, ?, ?, 'C', 'raw', 'medium', ?, ?
            WHERE NOT EXISTS (SELECT 1 FROM record WHERE category=? AND source_url=?)""",
            (category, r["url"], r.get("published") or r.get("created"), r.get("title") or r.get("id"),
             r.get("likes"), "likes" if "likes" in r else None, method, limits, category, r["url"]))


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    papers, total = arxiv()
    models = hf_models()
    (RAW / "arxiv.json").write_text(json.dumps({"query": ARXIV_Q, "total": total, "items": papers}, indent=1, ensure_ascii=False), encoding="utf-8")
    (RAW / "hf-models.json").write_text(json.dumps(models, indent=1, ensure_ascii=False), encoding="utf-8")
    con = db.connect()
    load(con, papers, "trend.paper", f"arXiv API query: {ARXIV_Q}; newest 100", "Keyword match; interest signal, not adoption")
    load(con, models, "trend.hf_model", "HF Hub search 'coder' top 500 by likes, created in period", "Likes = interest signal only")
    con.commit()
    print(f"arxiv total={total} stored={len(papers)} | hf models created in period={len(models)}")
