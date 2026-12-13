"""Anti-hallucination audit: re-fetch every source and check each stored record against it.

Usage: python automation/python/verify.py      (exit 1 if any check fails)
Writes data/sources/verification.json. Independent of the collectors' code paths where possible.
"""
import csv
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402
import sec  # noqa: E402
from collect_github import api, mask, token, PERIOD, PRODUCTS  # noqa: E402

ROOT = db.ROOT
_pages = {}


def norm(s):
    s = html.unescape(s or "")
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("—", "—").replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def page_text(url):
    if url not in _pages:
        raw = sec.get(url) if "sec.gov" in url else urllib.request.urlopen(
            urllib.request.Request(url, headers={"User-Agent": "STRATA-AI"}), timeout=60).read()
        _pages[url] = norm(re.sub(r"<[^>]+>", " ", raw.decode("utf-8", "ignore")))
    return _pages[url]


def quote_found(text, quote, window=300):
    """All '...'-separated fragments must appear in order, each within `window` chars of the previous."""
    pos = None
    for frag in [norm(f).strip(' "*') for f in quote.split("...") if f.strip(' ."*')]:
        i = text.find(frag) if pos is None else text.find(frag, pos)
        if i < 0 or (pos is not None and i - pos > window):
            return False
        pos = i + len(frag)
    return pos is not None


def numbers(s):
    out = set()
    for m in re.finditer(r"([\d,]*\.?\d+)\s*(B|billion|M|million)?", s or ""):
        v = float(m.group(1).replace(",", ""))
        out |= {v, v * {"B": 1e9, "billion": 1e9, "M": 1e6, "million": 1e6}.get(m.group(2), 1)}
    return out


def check_manual(fails):
    n, last_quote = 0, None
    for r in csv.DictReader(open(ROOT / "data/sources/manual/facts.csv", encoding="utf-8", newline="")):
        q = r["quote"]
        if q.startswith("(same"):
            q = last_quote
            if not quote_found(norm(q), r["original_value"].replace("$", "").split(" per")[0].split(" /")[0]) and \
               r["original_value"] not in q:
                fails.append(("manual", r["category"], r["entity_id"], "value not in inherited quote"))
        last_quote = q
        if not quote_found(page_text(r["source_url"]), q):
            fails.append(("manual", r["category"], r["entity_id"], "quote not found on page"))
        if r["normalized_value"] and float(r["normalized_value"]) not in numbers(q + " " + r["original_value"]):
            fails.append(("manual", r["category"], r["entity_id"], f"normalized {r['normalized_value']} not in quote/original"))
        n += 1
    return n


def check_db_vs_csv(con, fails):
    rows = {(r["entity_id"], r["category"], r["period"], r["source_url"]): r for r in
            csv.DictReader(open(ROOT / "data/sources/manual/facts.csv", encoding="utf-8", newline=""))}
    db_rows = con.execute("SELECT entity_id, category, period, source_url, original_value, normalized_value FROM record "
                          "WHERE methodology LIKE 'Transcribed%'").fetchall()
    for e, c, p, u, ov, nv in db_rows:
        r = rows.get((e, c, p, u))
        if not r or r["original_value"] != ov or (r["normalized_value"] and float(r["normalized_value"]) != nv):
            fails.append(("manual-db", c, e, "DB row differs from facts.csv"))
    if len(db_rows) != len(rows):
        fails.append(("manual-db", "*", "*", f"DB {len(db_rows)} vs CSV {len(rows)}"))
    return len(db_rows)


def check_xbrl(con, fails):
    cache, n = {}, 0
    for e, c, p, v, m in con.execute("SELECT entity_id, category, period, normalized_value, methodology FROM record "
                                     "WHERE source_id='sec-edgar' AND category!='financial.free_cash_flow'"):
        concept, form, accn = re.search(r"us-gaap:(\w+), form (.+?), accession ([\w-]+)", m).groups()
        cik = {"co:microsoft": "0000789019", "co:alphabet": "0001652044", "co:meta": "0001326801"}[e]
        if cik not in cache:  # fresh download, not the collector's cached file
            cache[cik] = json.loads(sec.get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"))["facts"]["us-gaap"]
        if form.split("/")[0] not in ("10-K", "10-Q"):
            fails.append(("sec", c, e, f"{p} from non-financial-statement form {form}"))
        start, end = p.split(" ")[1].split("..")
        ok = any(f.get("start") == start and f["end"] == end and f["accn"] == accn and f["val"] == v
                 for f in cache[cik][concept]["units"]["USD"])
        if not ok:
            fails.append(("sec", c, e, f"{p} value {v} not in SEC filing {accn}"))
        n += 1
    for e, p, v, m in con.execute("SELECT entity_id, period, normalized_value, methodology FROM record "
                                  "WHERE category='financial.free_cash_flow'"):
        ocf = con.execute("SELECT normalized_value FROM record WHERE entity_id=? AND period=? AND category='financial.operating_cash_flow'", (e, p)).fetchone()
        cap = con.execute("SELECT normalized_value FROM record WHERE entity_id=? AND period=? AND category='financial.capex'", (e, p)).fetchone()
        if not (ocf and cap and ocf[0] - cap[0] == v):
            fails.append(("fcf", p, e, "FCF != OCF - capex"))
        n += 1
    return n


def check_anthropic(con, fails):
    text = page_text("https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm")
    text = text[text.find("Summary Consolidated Financial"):]
    n = 0
    for c, label in (("financial.revenue", "Revenue $"), ("financial.net_income", "Net loss (2) $")):
        i = text.find(label)
        row = text[i:i + 120]
        for (p, v) in con.execute("SELECT period, normalized_value FROM record WHERE entity_id='co:anthropic' AND category=?", (c,)):
            shown = f"{abs(v) / 1e6:,.0f}"
            if i < 0 or shown not in row:
                fails.append(("s1a", c, p, f"{shown} not in 424B4 row"))
            n += 1
    ipo = page_text("https://www.anthropic.com/news/ipo-close")
    if 'began trading on the Nasdaq Global Select Market on November 19, 2026 under the symbol "ANT."' not in ipo:
        fails.append(("seed", "co:anthropic", "listing", "IPO sentence not found"))
    subs = json.loads(sec.get("https://data.sec.gov/submissions/CIK0002130357.json"))
    if subs.get("tickers") != ["ANT"] or subs.get("exchanges") != ["Nasdaq"]:
        fails.append(("seed", "co:anthropic", "listing", "SEC submissions ticker/exchange mismatch"))
    return n + 2


def check_seed_model(fails):
    t = page_text("https://learn.chatgpt.com/docs/whats-new/gpt-63-astra")
    for s in ["gpt-6.3-astra", "December 11, 2026", "Codex"]:
        if s not in t:
            fails.append(("seed", "md:gpt-6.3-astra", s, "not on official page"))
    return 1


def check_github(con, fails):
    tok, n = token(), 0
    repo_of = {pid: repo for pid, (repo, _) in PRODUCTS.items()}
    labels_of = {pid: set(lbl.split(",")) for pid, (_, lbl) in PRODUCTS.items()}
    for fid, pid, url, title, created in con.execute("SELECT id, entity_id, source_url, title, created_at FROM feedback"):
        repo, num = fid[3:].split("#")
        i = api(f"repos/{repo}/issues/{num}", tok)
        problems = []
        if repo != repo_of[pid]: problems.append("wrong product")
        if i["html_url"] != url: problems.append("url")
        if mask(i["title"]) != title: problems.append("title")
        if i["created_at"] != created: problems.append("created_at")
        if not PERIOD[0] <= created[:10] <= PERIOD[1]: problems.append("outside period")
        if "pull_request" in i: problems.append("is a PR")
        if not labels_of[pid] & {l["name"] for l in i["labels"]}: problems.append("filter label missing now")
        if problems:
            fails.append(("github-issue", fid, pid, ",".join(problems)))
        n += 1
    for pid, url, tag, pub in con.execute("SELECT entity_id, source_url, original_value, published_at FROM record WHERE category='release'"):
        r = api(f"repos/{repo_of[pid]}/releases/tags/{urllib.parse.quote(tag)}", tok)
        if r["html_url"] != url or r["published_at"] != pub or r["prerelease"]:
            fails.append(("github-release", tag, pid, "mismatch"))
        n += 1
    return n


def fetch(url, timeout=120):
    """GET with backoff on 429/503 (arXiv and HF rate-limit repeated audits)."""
    for wait in (0, 10, 30, 60):
        time.sleep(wait)
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "STRATA-AI"}), timeout=timeout).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or wait == 60:
                raise


def check_trends(con, fails):
    rows = con.execute("SELECT source_url, original_value FROM record WHERE category='trend.paper'").fetchall()
    ids = [u.rsplit("/abs/", 1)[1] for u, _ in rows]
    feed = ET.fromstring(fetch(
        "https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"id_list": ",".join(ids), "max_results": len(ids)})))
    ns = {"a": "http://www.w3.org/2005/Atom"}
    live = {e.find("a:id", ns).text: re.sub(r"\s+", " ", e.find("a:title", ns).text).strip() for e in feed.findall("a:entry", ns)}
    for u, t in rows:
        if live.get(u) != t:
            fails.append(("arxiv", u, "", "id/title not confirmed by arXiv"))
    n = len(rows)
    for u, likes in con.execute("SELECT source_url, normalized_value FROM record WHERE category='trend.hf_model'"):
        time.sleep(0.5)
        mid = u.split("huggingface.co/", 1)[1]
        try:
            m = json.loads(fetch(f"https://huggingface.co/api/models/{mid}"))
            if m.get("id") != mid:
                fails.append(("hf", mid, "", "id mismatch"))
        except Exception as ex:  # deleted/renamed models surface here
            fails.append(("hf", mid, "", f"not reachable: {ex}"))
        n += 1
    return n


def check_features(con, fails):
    from collect_features import INDEX, get, index_line
    idx = {pid: get(u) for pid, u in INDEX.items()}
    n = 0
    for pid, cat, url, m in con.execute("SELECT entity_id, category, source_url, methodology FROM record WHERE category LIKE 'feature.%'"):
        if index_line(idx[pid], url) != m.split("Quote: ", 1)[1]:
            fails.append(("feature", cat, pid, "doc index line changed or missing"))
        n += 1
    return n


def check_integrity(con, fails):
    q = lambda s: con.execute(s).fetchone()[0]
    rules = {
        "synthetic (H) records exist": q("SELECT count(*) FROM record WHERE evidence_class='H'"),
        "assumption (G) outside our company": q("SELECT count(*) FROM record WHERE evidence_class='G' AND entity_id!='co:strata'"),
        "non-assumption raw record without source URL": q("SELECT count(*) FROM record WHERE layer='raw' AND evidence_class!='G' AND (source_url IS NULL OR source_url='')"),
        "AI-layer records (no analysis has run yet)": q("SELECT count(*) FROM record WHERE layer='ai'"),
        "feedback with AI labels but no analysis run": q("SELECT count(*) FROM feedback WHERE category_ai IS NOT NULL AND analysis_run_id IS NULL"),
        "eval results marked executed": q("SELECT count(*) FROM eval_result WHERE executed=1"),
        "opportunity scores present": q("SELECT count(*) FROM opportunity_score"),
    }
    for k, v in rules.items():
        if v:
            fails.append(("integrity", k, "", str(v)))
    return len(rules)


if __name__ == "__main__":
    con, fails, counts = db.connect(), [], {}
    for name, fn in [("manual_quotes", lambda: check_manual(fails)), ("manual_db", lambda: check_db_vs_csv(con, fails)),
                     ("sec_xbrl_fcf", lambda: check_xbrl(con, fails)), ("anthropic", lambda: check_anthropic(con, fails)),
                     ("seed_model", lambda: check_seed_model(fails)), ("github", lambda: check_github(con, fails)),
                     ("trends", lambda: check_trends(con, fails)), ("features", lambda: check_features(con, fails)), ("integrity", lambda: check_integrity(con, fails))]:
        counts[name] = fn()
        print(f"{name}: checked {counts[name]}")
    report = {"run_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "checked": counts,
              "failures": [list(f) for f in fails]}
    (ROOT / "data/sources/verification.json").write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"FAILURES: {len(fails)}")
    for f in fails:
        print(" -", f)
    sys.exit(1 if fails else 0)
