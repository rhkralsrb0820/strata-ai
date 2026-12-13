# CLAUDE.md — STRATA AI

- 요구사항: `product/PRD.md` (현행). 소스 상태: `data/sources/registry.md`. Codex 규칙: `AGENTS.md`.
- Claude Code 담당: `frontend/`, `backend/`, `database/`, `automation/`, `data/`, `ai/tasks/`, `tests/`. `analytics/`, `ai/results/`는 수정 금지(Codex 담당).
- 비용이 드는 API·서비스는 AI PM 승인 전 호출 금지.
- 개인정보는 `.env`에만 저장 (git 제외). SEC 요청은 `automation/python/sec.py`를 거침(최대 5 req/s).
- 사용한 AI 기능·차트는 매번 PM에게 보고 (PRD §11).
- 테스트: `python -m pytest -q tests` · 출처 재대조(데이터 바꾼 뒤 필수): `python automation/python/verify.py` (실패 0이어야 함)
- 가상 데이터 생성 금지. 수치·인용은 공식 원문 그대로, 출처 URL 필수.
