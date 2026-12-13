"""Financials from SEC: XBRL company facts (MSFT, GOOGL, META) + Anthropic S-1/A summary table.

Usage: python automation/python/collect_sec.py   (needs SEC_USER_AGENT in .env; max 5 req/s via sec.py)
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import db  # noqa: E402
import sec  # noqa: E402

RAW = sec.ROOT / "data" / "raw" / "sec"
XBRL = {"co:microsoft": "0000789019", "co:alphabet": "0001652044", "co:meta": "0001326801"}
CONCEPTS = {  # category -> us-gaap concepts in preference order
    "financial.revenue": ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues"],
    "financial.gross_profit": ["GrossProfit"],
    "financial.operating_income": ["OperatingIncomeLoss"],
    "financial.net_income": ["NetIncomeLoss"],
    "financial.rnd_expense": ["ResearchAndDevelopmentExpense"],
    "financial.capex": ["PaymentsToAcquirePropertyPlantAndEquipment"],
    "financial.operating_cash_flow": ["NetCashProvidedByUsedInOperatingActivities"],
}
S1A_URL = "https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm"  # final prospectus 424B4 (2026-11-19); same figures as S-1/A 1-3
S1A_PERIODS = ["FY2023", "FY2024", "FY2025", "9M2025", "9M2026"]  # column order of the summary table


def facts(units, annual_years=3, quarters=8):
    """Pick annual (~1y) and quarterly (~3m) USD values; latest filing wins per period."""
    best = {}
    for f in units.get("USD", []):
        if "start" not in f or f.get("form", "").split("/")[0] not in ("10-K", "10-Q"):
            continue  # financial statements only (e.g. skip DEF 14A pay-vs-performance tags)
        days = (date.fromisoformat(f["end"]) - date.fromisoformat(f["start"])).days
        kind = "FY" if 350 <= days <= 380 else "Q" if 80 <= days <= 100 else None
        if not kind:
            continue
        key = (kind, f["start"], f["end"])
        if key not in best or f["filed"] > best[key]["filed"]:
            best[key] = f
    fy = sorted((v for k, v in best.items() if k[0] == "FY"), key=lambda v: v["end"])[-annual_years:]
    q = sorted((v for k, v in best.items() if k[0] == "Q"), key=lambda v: v["end"])[-quarters:] if quarters else []
    return [("FY", v) for v in fy] + [("Q", v) for v in q]


def insert(con, entity, category, period, published, value, url, layer="raw", method=None, limits=None):
    return con.execute("""
        INSERT INTO record (entity_id, category, source_id, source_url, period, published_at, original_value,
                            normalized_value, unit, currency, evidence_class, layer, confidence, methodology, limitations)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'USD', 'USD', 'A', ?, 'high', ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM record WHERE entity_id=? AND category=? AND period=?)""",
        (entity, category, "anthropic-424b4" if entity == "co:anthropic" else "sec-edgar", url, period, published,
         str(value), value, layer, method, limits, entity, category, period))


def collect_xbrl(con):
    n = 0
    for entity, cik in XBRL.items():
        path = RAW / f"companyfacts-{cik}.json"
        path.write_bytes(sec.get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"))
        gaap = json.loads(path.read_text(encoding="utf-8"))["facts"]["us-gaap"]
        values = {}
        for category, concepts in CONCEPTS.items():
            present = [c for c in concepts if c in gaap]
            if not present:
                continue
            # companies switch concepts over time (e.g. Alphabet): merge all, latest filing wins per period
            merged = {"USD": [dict(f, concept=c) for c in present for f in gaap[c]["units"].get("USD", [])]}
            # cash-flow items are year-to-date in 10-Qs (only Q1 is 3 months) -> annual only
            ytd = category in ("financial.capex", "financial.operating_cash_flow")
            for kind, f in facts(merged, quarters=0 if ytd else 8):
                concept = f["concept"]
                period = f"{kind} {f['start']}..{f['end']}"
                url = f"https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK={cik}&type={f['form']}"
                n += insert(con, entity, category, period, f["filed"], f["val"], url,
                            method=f"XBRL us-gaap:{concept}, form {f['form']}, accession {f['accn']}",
                            limits="Company-level total, not AI-product revenue").rowcount
                values[(category, period)] = f["val"]
        for (category, period), ocf in list(values.items()):
            if category == "financial.operating_cash_flow" and ("financial.capex", period) in values:
                n += insert(con, entity, "financial.free_cash_flow", period, None, ocf - values[("financial.capex", period)],
                            None, layer="processed", method="Operating cash flow - capex (PaymentsToAcquirePropertyPlantAndEquipment)",
                            limits="Simple FCF definition; companies may define FCF differently").rowcount
    return n


def parse_s1a_row(text, label):
    """Return the 5 numbers (USD millions) of a summary-table row; parentheses = negative."""
    m = re.search(re.escape(label) + r"(?: \(\d\))? ((?:\$ \(?[\d,]+\)? ?){5})", text)
    if not m:
        raise ValueError(f"row not found: {label}")
    nums = re.findall(r"\(?[\d,]+\)?", m.group(1))
    return [-int(n.strip("()").replace(",", "")) if n.startswith("(") else int(n.replace(",", "")) for n in nums]


def collect_anthropic(con):
    path = RAW / "anthropic-424b4.htm"
    if not path.exists():
        path.write_bytes(sec.get(S1A_URL))
    text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", path.read_text(encoding="utf-8", errors="ignore"))))
    summary = text[text.find("Summary Consolidated Financial"):]
    n = 0
    for category, label in (("financial.revenue", "Revenue"), ("financial.net_income", "Net loss")):
        for period, val in zip(S1A_PERIODS, parse_s1a_row(summary, label)):
            audited = period.startswith("FY")
            n += insert(con, "co:anthropic", category, period, "2026-11-19", val * 1_000_000, S1A_URL,
                   method=f"424B4 prospectus summary consolidated statements of operations, row '{label}', USD millions",
                   limits=("Audited annual" if audited else "Unaudited interim (9 months)")
                   + "; company-level, no product breakdown").rowcount
    return n


if __name__ == "__main__":
    con = db.connect()
    print("xbrl records", collect_xbrl(con))
    print("anthropic records", collect_anthropic(con))
    con.commit()
