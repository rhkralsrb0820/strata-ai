import sqlite3
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
import db  # noqa: E402


@pytest.fixture
def con(tmp_path):
    return db.init(tmp_path / "t.db")


def test_seed_loaded(con):
    assert con.execute("SELECT count(*) FROM opportunity").fetchone()[0] == 5
    assert con.execute("SELECT round(sum(weight), 6) FROM criterion").fetchone()[0] == 1.0
    # every profile value of our company is a user assumption
    assert con.execute("SELECT DISTINCT evidence_class FROM record WHERE entity_id='co:strata'").fetchall() == [("G",)]


def test_missing_score_is_null_not_zero(con):
    con.execute("INSERT INTO opportunity_score (opportunity_id, criterion_id, score) VALUES ('C','pain',NULL)")
    with pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO opportunity_score (opportunity_id, criterion_id, score) VALUES ('C','gap',0)")


def test_assumption_cannot_pose_as_raw_data(con):
    with pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO record (category, evidence_class, layer) VALUES ('x','G','raw')")


def test_unknown_entity_rejected(con):
    with pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO relation (from_id, to_id, type, context) VALUES ('pr:nope','co:openai','developed_by','')")
