import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
from collect_sec import facts, parse_s1a_row  # noqa: E402


def test_parse_s1a_row_negative_and_footnote():
    text = "Revenue $ 41 $ 386 $ 4,585 $ 2,545 $ 33,242 Operating ... Net loss (2) $ (1,531) $ (8,309) $ (41,965) $ (25,107) $ (104,039) Net"
    assert parse_s1a_row(text, "Revenue") == [41, 386, 4585, 2545, 33242]
    assert parse_s1a_row(text, "Net loss") == [-1531, -8309, -41965, -25107, -104039]


def test_facts_keeps_latest_filing_and_splits_annual_quarterly():
    units = {"USD": [
        {"start": "2024-07-01", "end": "2025-06-30", "val": 100, "filed": "2025-07-30", "form": "10-K", "accn": "a"},
        {"start": "2024-07-01", "end": "2025-06-30", "val": 101, "filed": "2026-07-30", "form": "10-K", "accn": "b"},  # restated
        {"start": "2025-07-01", "end": "2025-09-30", "val": 30, "filed": "2025-10-30", "form": "10-Q", "accn": "c"},
        {"start": "2025-01-01", "end": "2025-09-30", "val": 80, "filed": "2025-10-30", "form": "10-Q", "accn": "d"},  # 9M: skipped
        {"start": "2024-07-01", "end": "2025-06-30", "val": 999, "filed": "2027-01-01", "form": "DEF 14A", "accn": "f"},  # proxy: skipped
        {"end": "2025-09-30", "val": 5, "filed": "2025-10-30", "form": "10-Q", "accn": "e"},  # instant: skipped
    ]}
    out = facts(units)
    assert [(k, v["val"]) for k, v in out] == [("FY", 101), ("Q", 30)]


def test_quarters_zero_means_annual_only():
    units = {"USD": [
        {"start": "2025-01-01", "end": "2025-12-31", "val": 9, "filed": "2026-02-01", "form": "10-K", "accn": "a"},
        {"start": "2026-01-01", "end": "2026-03-31", "val": 2, "filed": "2026-04-30", "form": "10-Q", "accn": "b"},
    ]}
    assert [(k, v["val"]) for k, v in facts(units, quarters=0)] == [("FY", 9)]
