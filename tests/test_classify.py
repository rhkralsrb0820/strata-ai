import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
import classify  # noqa: E402

ISSUE = ("[VS Code] Extension hangs on startup", "After update the panel stays blank.\nNo   output in logs.")


def item(**kw):
    base = {"id": "x", "category": "crash_hang", "severity": 3, "hypotheses": [], "evidence_quote": "the panel stays blank",
            "confidence": "high", "insufficient_evidence": False, "duplicate_of": None, "rationale": "r"}
    return {**base, **kw}


def test_accepts_verbatim_quote_with_whitespace_differences():
    assert classify.check(item(evidence_quote="no output in logs."), ISSUE) == []


def test_rejects_paraphrased_quote():
    assert classify.check(item(evidence_quote="the extension freezes when starting"), ISSUE)


def test_rejects_unknown_category_and_severity():
    assert len(classify.check(item(category="bugs", severity=0), ISSUE)) == 2


def test_insufficient_evidence_must_leave_fields_empty():
    assert classify.check(item(insufficient_evidence=True), ISSUE)
    assert classify.check(item(insufficient_evidence=True, category=None, severity=None), ISSUE) == []
