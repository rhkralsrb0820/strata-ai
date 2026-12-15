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

## n8n 자동화 (Day 8~, 로컬 self-hosted · 무료)
수집·정규화 로직은 Python에만 있고, n8n은 **스케줄·트리거·결과 확인**만 맡습니다 (n8n 없이도 같은 명령으로 갱신 가능).

| WF | 파일 | 하는 일 | 스케줄 |
|---|---|---|---|
| 01 | `automation/n8n/WF01-releases.json` | `collect_github.py releases` → 새 정식 릴리스 수 판정 → 알림 메시지 | 매일 09시 |
| 02 | `automation/n8n/WF02-issues.json` | `collect_github.py issues` → `classify.py export` → 요약 (분류는 Codex T-001 + PM 검토) | 매주 월 09시 |

설치 (Node 24 필요):
```
npm install -g n8n@2.50.9 --prefix %USERPROFILE%\tools\n8n      # Node 24로 실행
automation\n8n\run.cmd import:workflow --input=automation\n8n\WF01-releases.json
automation\n8n\run.cmd import:workflow --input=automation\n8n\WF02-issues.json
automation\n8n\run.cmd                                           # http://localhost:5678
```
- `run.cmd`는 n8n 2.x에서 기본 비활성인 Execute Command 노드를 켭니다(로컬 Python 실행용). 127.0.0.1에만 열리고 텔레메트리는 끕니다.
- 스케줄은 워크플로를 **Active**로 켤 때만 동작합니다(기본 꺼짐).
- 검증(2026-12-15): n8n 2.50.9 로컬에서 `run.cmd execute --id=...`로 WF01·WF02 실제 실행 성공 (WF01: 새 릴리스 0건, Codex 38·Claude Code 68건 = DB와 일치 / WF02: 표본 120건 동일, export 120건).
- 이 PC에서는 n8n 설치 중 Kafka 노드 네이티브 빌드가 실패해 `--ignore-scripts`로 설치 후 `sqlite3`만 `npm run install`로 받았습니다 (Kafka 노드는 사용 안 함).
