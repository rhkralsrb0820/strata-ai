# STRATA AI

AI 시장·전략 인텔리전스 플랫폼 (AI PM 포트폴리오 파일럿). 요구사항은 [product/PRD.md](product/PRD.md).

## 설정
1. `.env.example`을 `.env`로 복사하고 `SEC_USER_AGENT="STRATA AI <영문 이름> <이메일>"` 입력 (`.env`는 git 제외).
2. GitHub 접근은 `gh auth login` 토큰 사용.
3. 테스트: `python -m pytest -q tests`

## 화면 실행 (Day 5~)
```
cd frontend && npm install && npm run build && npm start   # http://localhost:3000
```
- DB: `database/strata.db` (없으면 `python automation/python/db.py init` 후 수집기 실행)
- 스모크 테스트(DB **복사본**으로 띄운 서버 대상): `STRATA_DB_PATH=<복사본> npx next start -p 3100` → `node e2e/smoke.mjs http://localhost:3100`

## 고객 피드백 분류 (Day 7, Codex)
```
python automation/python/classify.py export      # ai/tasks/T-001-input.jsonl (로컬 전용)
codex exec -m gpt-6.3-astra -s read-only -C . --output-schema ai/tasks/T-001.schema.json -o ai/results/T-001.json "ai/tasks/T-001.md 요청서를 읽고 그대로 수행하세요."
python automation/python/classify.py import      # 인용문 원문 대조·스키마 검증 후 DB 반영
```
검토: http://localhost:3000/customer-voice (확인·수정·제외 → change_log)
