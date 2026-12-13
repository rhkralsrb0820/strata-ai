import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
from verify import numbers, quote_found  # noqa: E402

PAGE = "Plus Power a few focused coding sessions each week. $20 /month Get Plus ... Business $25 per user"


def test_quote_must_match_verbatim():
    assert quote_found(PAGE, "Power a few focused coding sessions each week. $20 /month")
    assert not quote_found(PAGE, "Power a few focused coding sessions each week. $19 /month")  # altered value
    assert not quote_found(PAGE, "an invented sentence")


def test_fragments_must_be_in_order_and_close():
    assert quote_found(PAGE, "Plus ... $20 /month")
    assert not quote_found(PAGE, "$20 /month ... Plus Power")  # wrong order
    assert not quote_found("A " + "x" * 400 + " B", "A ... B")  # too far apart


def test_numbers_scales_units():
    assert 6.6e9 in numbers("$6.6B") and 4e10 in numbers("$40 billion") and 0.4 in numbers("$0.40")
