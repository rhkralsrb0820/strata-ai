import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "automation" / "python"))
from collect_github import mask  # noqa: E402


def test_mask_pii_and_secrets():
    raw = ("contact me at jane.doe@corp.com, cc @octocat. key sk-abc123def456ghi789 "
           "token: abcdefghijklmnop1234 path C:\\Users\\janedoe\\proj and /Users/jdoe/x /home/bob/y ip 10.0.0.12 "
           "ghp_" + "a" * 36)
    out = mask(raw)
    for leaked in ["jane.doe@corp.com", "octocat", "sk-abc123", "abcdefghijklmnop1234",
                   "janedoe", "jdoe", "bob", "10.0.0.12", "ghp_aaa"]:
        assert leaked not in out, leaked
    assert "C:\\Users\\<user>\\proj" in out


def test_mask_keeps_normal_text():
    s = "VS Code extension v1.2.3 crashes on save in src/app.ts"
    assert mask(s) == s
    assert mask(None) is None
