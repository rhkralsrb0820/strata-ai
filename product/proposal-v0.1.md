# STRATA AI — 설계 제안서 v0.1 (승인 대기)

작성일: 2026-12-13 · 작성: Claude Code · 상태: **AI PM 승인 전, 코드 미작성**

> 표기: ✅ 확인함 · ⚠️ 확인 필요(제안 시점 기억 기반, Day 1에 실제 호출로 검증) · ❌ 사용 안 함

---

## 1. 요구사항 분석 (요약)

| 구분 | 핵심 | 14일 파일럿 해석 |
|---|---|---|
| 범위 | 5개 모듈 + 통합 분석 + 기회 점수 + 경영진 세션 + 기업 AI 확장성 | **AI 코딩 어시스턴트 / Codex vs Claude Code / OpenAI vs Anthropic**만 |
| 데이터 | Raw Data 없음, 무료·공개 우선, 출처·시점 필수, A~H 근거 등급 | 수집기부터 작성. 못 모으면 "확보량 + 한계" 공개 |
| 신뢰성 | 미확인 데이터 생성 금지, 미실행 분석을 완료로 표시 금지 | 모든 레코드에 `evidence_class`, 분석에 `analysis_run` 기록 |
| 자동화 | n8n 14일 체험, 종료 후에도 동작 | 수집 로직은 Python에만. n8n은 트리거·데모 역할 |
| 사람 개입 | AI 분류 수정, 가중치 조정, 의사결정 기록 | HITL 편집 UI 필수 |

**충돌·공백 3가지 (결정 필요)**
1. "우리 기업"이 정의돼 있지 않음 → Strategic Alignment, Gap 분석 불가. **가상 기업 프로필(G등급 가정)** 필요.
2. OpenAI·Anthropic은 비상장 → Module 04는 "공개 범위 확인" 화면이 상한. 재무 차트는 MSFT·GOOGL·META(SEC)로만 가능.
3. "GPT-6.3 Astra" 모델 접근 가능 여부 미확인 (Codex CLI 0.169.0은 설치 확인 ✅, 모델 접근은 Day 1 확인).

## 2. 비즈니스 가치

- **PM 포트폴리오 관점**: "데이터 → 근거 → 의사결정" 전 과정을 출처 추적 가능하게 보여주는 실물. 화면보다 **근거 등급·한계 표기**가 차별점.
- **실사용 관점**: AI 코딩 도구 선택·투자 판단에서 흩어진 가격표·릴리스·이슈·벤치마크를 한 곳에서 비교.
- **AI 활용 관점**: Claude Code(개발) + Codex(분석) 멀티 에이전트 협업 과정을 기록으로 남김.

## 3. 주요 사용자 및 시나리오

| 페르소나 | 핵심 질문 | 사용 화면 |
|---|---|---|
| AI PM (주 사용자) | 어떤 고객 문제가 미해결이고 무엇을 먼저 만들까? | Customer Voice → Opportunity |
| 경영진 | 투자·파일럿·보류 중 무엇? 근거는 충분한가? | Executive Overview → Strategy Session |
| 엔지니어링 리드 | 우리 업무에 어떤 모델이 가장 경제적인가? | AI Model Evaluation |
| 전략 분석가 | 경쟁사가 어디로 가는가? | Competitive Intelligence, Trends |

**대표 시나리오**: PM이 Customer Voice에서 "Reliability" 상위 이슈 확인 → 원문 링크 검토 후 오분류 2건 수정 → Opportunity에서 후보 등록·점수 입력 → 가중치 변경 시 순위 변동 확인 → Strategy Session에서 Decision Record(Pilot) 저장 → Markdown/PDF 내보내기.

## 4. 핵심 차별화 전략

1. **근거 사슬(Evidence Chain)**: 모든 결론 → 근거 레코드 → 원문 URL·수집일까지 클릭으로 추적.
2. **근거 등급 A~H 시각화**: 같은 차트 안에서도 공식/언론/가정/합성 데이터를 다른 스타일로 표시.
3. **데이터 충족률 우선**: 점수보다 "이 점수를 만든 데이터가 얼마나 있나"를 먼저 보여줌. 결측은 0점이 아니라 "N/A".
4. **결정까지 연결**: 분석으로 끝나지 않고 Decision Record(중단 조건 포함)로 종결.
5. **로컬·무료 운영**: SQLite 파일 하나 + Python 스크립트로 n8n·유료 API 없이 갱신.

## 5. 글로벌 유사 서비스 벤치마킹

| 서비스 | 참고할 점 | 가져오지 않을 점 |
|---|---|---|
| AlphaSense | 원문 하이라이트 + 출처 중심 검색 | 대규모 유료 콘텐츠 의존 |
| CB Insights | 기업·제품·투자 개체 관계 모델 | 정성 점수의 블랙박스 |
| PitchBook | 비상장사 펀딩 타임라인 | 추정 재무 수치 |
| Crayon / Klue | 경쟁사 변경 추적 피드 | 웹 대량 크롤링 |
| Dovetail / Productboard | 피드백 태깅·HITL 분류 | — |
| Artificial Analysis | 성능 vs 가격 산점도 | 자체 벤치마크 재현 주장 |
| Linear / Vercel | 밀도 높은 정보 구조, 키보드 중심, 다크 모드 | 브랜드 시각 요소 |

## 6. 실제 확보 가능한 무료 데이터 소스

| 모듈 | 소스 | 파일럿 활용 | 등급 |
|---|---|---|---|
| 01 경쟁 | `openai/codex` GitHub Releases | 최근 3개월 릴리스 | A |
| 01 경쟁 | `anthropics/claude-code` CHANGELOG.md / Releases | 최근 3개월 업데이트 | A |
| 01 경쟁 | 공식 가격 페이지 (OpenAI, Anthropic) | **수동 입력 + URL·캡처일** | A |
| 01 경쟁 | 공식 문서(기능) | 수동 입력 기능 매트릭스 | A |
| 01 경쟁 | 채용 공고 (Greenhouse/Ashby 공개 보드 API) | 선택, 전략 방향 신호 | A ⚠️ |
| 02 고객 | `openai/codex`, `anthropics/claude-code` GitHub Issues | **100건+ 목표의 주력** | D |
| 02 고객 | Hacker News (Algolia HN Search API) | 보조 | D |
| 02 고객 | Stack Overflow (Stack Exchange API) | 보조, 양 적을 수 있음 | D |
| 03 모델 | 공식 모델 문서·가격·System Card | 수동 입력 | A |
| 03 모델 | Artificial Analysis API | 성능 지표 5개+ | B ⚠️ |
| 03 모델 | 논문·공식 벤치마크(SWE-bench 등) 공개 결과 | 수동 입력 | B/C |
| 04 재무 | SEC EDGAR (XBRL companyfacts) | MSFT·GOOGL·META | A |
| 04 재무 | OpenAI·Anthropic 공식 투자 발표 | 펀딩 타임라인 (금액은 공식 발표만) | A/E |
| 05 트렌드 | arXiv API | 관련 논문 10건+ | C |
| 05 트렌드 | Hugging Face Hub API | 코딩 모델 공개 동향 | C |
| 05 트렌드 | OpenAlex | 주제별 논문 증가 | C ⚠️ |

**제외**: Reddit(API 약관 제한), G2·Capterra 리뷰(스크래핑 금지 약관), 유료 언론 DB, OpenDART(파일럿 대상 기업 없음 — 확장 시 사용).

## 7. 데이터별 API 접근·이용 제한

| 소스 | 인증 | 제한 (⚠️ Day 1 재확인) | 비고 |
|---|---|---|---|
| GitHub REST API | 없음 / PAT | 비인증 60 req/h, PAT 5,000 req/h | PAT 필요 (AI PM 발급) |
| SEC EDGAR | 없음 | 초당 10 요청, User-Agent에 연락처 필수 | 연락처 표기 문자열은 PM 결정 |
| arXiv API | 없음 | 요청 간 3초 권장 | |
| HN Algolia | 없음 | 관대한 편 | |
| Stack Exchange | 키 선택 | 무키 일 300, 키 사용 시 일 10,000 | |
| Hugging Face Hub | 선택 | 공개 메타데이터 조회 가능 | |
| OpenAlex | 이메일/키 | 정책 변경 이력 있음 | ⚠️ |
| Artificial Analysis | 무료 API 키 | 출처 표기 조건 | ⚠️ 약관 확인 후 사용 |
| 공식 가격·문서 페이지 | — | 자동 스크래핑 대신 수동 입력 | robots·약관 리스크 회피 |

## 8. 전체 시스템 아키텍처

```
[수집 Python 스크립트] ──▶ data/raw/*.jsonl (원본 그대로, 수집일 포함)
        │  검증·중복제거·정규화 (Python)
        ▼
[SQLite: database/strata.db]  ◀── 수동 입력(가격·기능·가정) via 웹 UI
        │            ▲
        │            └── Codex 분석 결과 (ai/results/*.json → import 스크립트)
        ▼
[Next.js 앱 (UI + API Routes)] ──▶ 차트(ECharts) · 내보내기(CSV/JSON/PNG/MD/PDF)

트리거: 수동 실행 → n8n(체험 중, 선택) → GitHub Actions / Windows 작업 스케줄러(이후)
```

- **단일 진실 원천 = SQLite 파일 1개**. Claude Code·Codex·n8n 모두 이 스키마를 공유.
- 외부 지시문은 원문 텍스트로만 저장, 분석 시 데이터로만 취급 (프롬프트 인젝션 가드레일).

## 9. 최종 추천 기술 스택 및 근거

| 영역 | 선택 | 근거 | 원안 대비 |
|---|---|---|---|
| 프론트+API | **Next.js (TypeScript) + API Routes** | 한 런타임에서 화면·DB 쓰기 처리 | **FastAPI 제외** — 서버 2개 운영 불필요 |
| 스타일 | Tailwind CSS (+ shadcn/ui 필요한 컴포넌트만) | 다크 모드·반응형 기본 | 동일 |
| 차트 | **Apache ECharts 단일** | 요구 차트 대부분 지원, PNG 내보내기 내장 | **Plotly 제외** — 차트 라이브러리 1개 |
| DB | **SQLite** | 사람이 수정(HITL·결정 기록)하는 쓰기가 많음, 파일 1개 | DuckDB 제외 (필요 시 DuckDB가 SQLite 파일 직접 읽음) |
| 수집·분석 | Python 3.12 + 표준 라이브러리 위주 (+ pandas 필요 시) | 이미 설치됨 ✅ | NumPy 등 필요할 때만 |
| PDF | 브라우저 인쇄 CSS (`window.print`) | 라이브러리 0개 | PDF 엔진 제외 |
| 다국어 | `ko.json` / `en.json` 사전 + 작은 훅 | i18n 프레임워크 불필요 | |
| 자동화 | Python CLI + GitHub Actions cron | n8n 종료 후 동일 동작 | n8n은 보조 |
| 테스트 | Pytest(계산·수집) + Playwright 스모크 몇 개 | 요구 QA 충족 최소 | Braintrust 등 ❌ |
| 배포 | Phase 5에서 Dockerfile + K8s 매니페스트 | 로컬 우선, 기존 배포 원칙 | |

## 10. Claude Code ↔ Codex 협업 방식

**확인 결과**: Codex CLI 0.169.0 설치 ✅, Claude Code용 Codex 플러그인(`codex:rescue` 등) 설치 ✅. GPT-6.3 Astra 접근은 ⚠️ 미확인.

| 영역(폴더) | 소유자 | 다른 쪽 권한 |
|---|---|---|
| `frontend/`, `backend/`, `database/`, `automation/`, `data/schemas/` | Claude Code | Codex 읽기만 |
| `analytics/`, `ai/results/` | Codex | Claude Code 읽기만 |
| `ai/tasks/` | Claude Code가 요청서 작성 | Codex가 읽고 실행 |

흐름:
1. Claude Code가 `ai/tasks/T-xxx.md` 작성 (목적·입력 쿼리·출력 JSON 스키마·완료 기준).
2. 플러그인으로 위임 가능하면 위임, 불가하면 PM이 Codex에서 직접 실행.
3. Codex가 `ai/results/T-xxx.json` 저장 — `model`, `run_at`, `tool`, `conditions`, `status` 필수.
4. Claude Code의 import 스크립트가 스키마 검증 후 DB에 `evidence_class=F`로 적재. 검증 실패·`status≠done`이면 "미실행"으로 표시.

## 11. n8n 14일 활용 계획

**제안: 체험 시작을 Day 8로 미룸.** Python 수집기가 먼저 있어야 n8n이 의미 있고, 체험 기간을 설계·대기에 낭비하지 않음.

| WF | 내용 | n8n 역할 | 파일럿 |
|---|---|---|---|
| 01 | 릴리스·가격 변경 | GitHub Releases HTTP 호출 → 변경 시 알림 | 구현 |
| 02 | GitHub Issues 수집 | HTTP → JSON → 저장소 커밋/웹훅 | 구현 |
| 03 | 모델·벤치마크 | Artificial Analysis 호출 | 키 있을 때만 |
| 04 | 공시·투자 발표 | SEC EDGAR 호출 | JSON만 제공 |
| 05 | 논문·동향 | arXiv 호출 | JSON만 제공 |
| 06 | 주간 보고서 준비 | 스케줄 → 보고서 생성 스크립트 트리거 | JSON만 제공 |

- n8n Cloud는 로컬 Python을 실행할 수 없음 → **같은 공개 API를 호출하는 얇은 워크플로**로 만들고, 정규화 로직은 Python에 둠.
- 실제 n8n에서 실행 확인 못 한 JSON은 파일명·README에 `UNVERIFIED` 표기.

## 12. 14일 이후 대체 자동화

| 방식 | 용도 | 비용 |
|---|---|---|
| `python -m automation.python.collect all` | 수동 갱신 (기본) | 0 |
| GitHub Actions cron (주 1회) | 수집 → raw JSONL 커밋 | 공개 repo 무료 / 비공개 월 무료 분량 내 |
| Windows 작업 스케줄러 | 로컬 PC 자동 갱신 | 0 |

## 13. Dashboard Wireframe (Executive Overview)

```
┌────────────┬──────────────────────────────────────────────────────────────┐
│ STRATA AI  │ 🔍 검색   [회사 ▾][제품 ▾][기간 ▾]     갱신: 12-13 09:00  ☾ KO/EN │
│            ├──────────────────────────────────────────────────────────────┤
│ 01 Overview│ Executive Summary (3줄, 각 문장에 근거 링크 · 근거 등급 배지)     │
│ 02 Company │──────────────────────────────────────────────────────────────│
│ 03 Compet. │ [데이터 충족률 Bullet]  피드백 132/100 · 지표 4/5 · 동향 11/10   │
│ 04 Voice   │──────────────────────────┬───────────────────────────────────│
│ 05 Models  │ 시장 변화 Timeline        │ 고객 문제 Pareto (상위 카테고리)    │
│ 06 Finance │ (Codex · Claude Code)    │ 막대=건수, 선=누적%               │
│ 07 Trends  ├──────────────────────────┼───────────────────────────────────┤
│ 08 Opport. │ 모델 성능 vs 가격 Scatter │ Top 3 기회 (점수 · 충족률 · 신뢰)   │
│ 09 Strategy│ + Pareto Frontier        │ → [Strategy Session으로]          │
│ 10 Reports ├──────────────────────────┴───────────────────────────────────┤
│ 11 Sources │ 재무 리스크 · 공개 범위 표 │ 권고 결정 · Next Actions            │
│ 12 Settings│ 모든 카드: 제목·단위·기간·출처·표본·방법론(ⓘ)·한계 표시            │
└────────────┴──────────────────────────────────────────────────────────────┘
```

## 14. 데이터베이스 초기 설계 (SQLite)

```
entity(id, kind[company|product|model], name, parent_id, meta_json)
relation(from_id, to_id, type[developed_by|powered_by|competes_with], source_id)
source(id, name, url, access_method, terms_note, checked_at)

record(                 -- 12장 거버넌스 필드 전부
  id, entity_id, category, source_id, source_url,
  published_at, collected_at, updated_at,
  original_value, normalized_value, unit, currency,
  evidence_class[A..H], layer[raw|processed|ai|assumption],
  confidence, validation_status, methodology, limitations)

feedback(id, entity_id, source_url, title, body, created_at, collected_at,
         dup_group, category_ai, category_human, severity, analysis_run_id)
change_log(id, table_name, row_id, field, old, new, changed_by, changed_at)
analysis_run(id, task_id, agent, model, tool, run_at, conditions, status)

eval_case(id, scenario, input, question, expected, criteria, critical_failure)
eval_result(id, case_id, model_entity_id, response, result, reviewer_feedback, run_at, executed[bool])

opportunity(id, title, description)
opportunity_score(opportunity_id, criterion, score[1..5|NULL], rationale, record_ids)
decision(id, title, problem, evidence, counter_evidence, solution, alternatives,
         impact, budget, owner, metrics, risks, stop_conditions, next_review,
         outcome[Invest|Pilot|Research|Hold|Stop], created_at)
```
- 회사·제품·모델은 `kind`로 구분된 개체, 관계는 `relation`으로 정의 (테이블 3개 대신 1+1).
- `score = NULL` → 결측 (0점 처리 금지), 충족률 = 비NULL 항목 수 / 6.

## 15. 14일 일별 개발 계획

| Day | 작업 | 산출물 | PM 확인 |
|---|---|---|---|
| 1 | 소스 실제 호출 검증, 약관 확인, Codex 모델 접근 확인 | `data/sources/registry.md` (⚠️ 항목 해소) | ✔ |
| 2 | SQLite 스키마, 시드 개체(2사·2제품·모델) | `database/schema.sql`, seed | |
| 3 | GitHub Releases/CHANGELOG, Issues 수집기 | raw JSONL, 수집 건수 보고 | ✔ |
| 4 | HN·arXiv·HF·SEC 수집기, 가격·기능 수동 입력 | 수집 리포트 | |
| 5 | Next.js 골격, 내비 12개, 다크 모드, 필터 | 빈 화면 + 상태(로딩·빈·오류) | ✔ |
| 6 | Competitive: 기능 매트릭스, 가격 비교, 릴리스 타임라인 | 03 화면 | |
| 7 | Codex 분류 요청서 → 결과 import, HITL 수정 UI | 04 데이터 | ✔ (분류 샘플 검수) |
| 8 | Customer Voice 차트 + **n8n 체험 시작**, WF01·02 | 04 화면, n8n JSON | |
| 9 | Model Eval: 공개 지표 비교 + 평가셋 작성/수동 응답 등록 | 05 화면 | |
| 10 | Financial 공개 범위 + Trends 요약 | 06·07 화면 | |
| 11 | Opportunity 점수·가중치 슬라이더·민감도 | 08 화면 | ✔ (후보 3개 검토) |
| 12 | Strategy Session, Decision Record, 내보내기(MD/PDF/CSV/JSON/PNG) | 09·10 화면 | |
| 13 | GitHub Actions 대체 자동화, n8n 없이 갱신 검증 | 워크플로 파일 | |
| 14 | Pytest·Playwright, 반응형, 수치 대조, 결과 보고 | QA 보고서(수행/미수행 구분) | ✔ |

**버퍼 없음이 리스크** → 밀리면 Day 10(Financial·Trends)을 "공개 범위 표 + 목록"으로 축소.

## 16. MVP 필수 vs 후순위

| 필수 (14일) | 후순위 |
|---|---|
| Executive Overview, Competitive, Customer Voice, Model Eval(공개 지표+평가셋), Opportunity, Strategy Session | Company Explorer 고도화, 글로벌 검색 |
| 근거 링크·등급 배지·충족률 | 영어 UI 전체 번역 (키 구조만 먼저) |
| HITL 분류 수정 + 변경 이력 | RAG / 임베딩 기반 중복 탐지 |
| 내보내기 MD·PDF(인쇄)·CSV·JSON·PNG | 60분 워크숍 타이머 UX |
| Python 수집 + GitHub Actions | Enterprise AI Scalability 시뮬레이터 (Phase 4) |
| n8n WF01·02 | WF03~06 실검증, PostgreSQL 이전, K8s 배포 |

## 17. 예상 비용

| 항목 | 비용 |
|---|---|
| 데이터 소스 | 0 (모두 무료/공개) |
| Claude Code, Codex | 기존 구독 내 (추가 0) |
| n8n Cloud | 체험 14일 0, 이후 미사용 |
| GitHub Actions | 공개 repo 0 |
| LLM API 직접 호출 | **기본 0** — 분류는 Codex 세션으로 처리. API 사용은 사전 승인 시에만, 실행 전 공식 가격으로 견적 제출 |
| 호스팅 | 파일럿 로컬 0 |

## 18. 기술적 위험과 대응

| 위험 | 영향 | 대응 |
|---|---|---|
| GitHub Issues는 불만 많은 사용자 편향 | 잘못된 일반화 | 모든 차트에 "공개 게시물 기준, 발생률 아님" 표기 |
| 중복 신고 | 문제 과대평가 | 제목 정규화 + `dup_group` + HITL 병합 |
| 가격 페이지 변경·약관 | 수집 실패 | 수동 입력 + 캡처일, 주 1회 확인 체크리스트 |
| GPT-6.3 Astra 접근 불가 | 분석 지연 | 요청서 파일 → PM 수동 실행 경로 |
| 비상장사 재무 없음 | Module 04 빈약 | 공개 범위 표로 한계 명시, 추정 금지 |
| 이슈 본문 내 프롬프트 인젝션 | 분석 오염 | 원문은 데이터로만 전달, 구조화 출력 스키마 검증 |
| 14일 일정 | 미완성 | Day 10 축소안, 필수 범위 고정 |
| n8n 체험 종료 | 자동화 중단 | 로직은 Python, n8n은 얇은 호출만 |

## 19. 성공 지표 및 완료 기준

- **데이터**: 피드백 ≥100건(실제 수 공개), 비교 지표 ≥5개, 동향 ≥10건, 릴리스 최근 3개월 전부. 모든 레코드 출처 URL·수집일 100%.
- **추적성**: 대시보드 모든 결론에서 2클릭 이내 원문 도달.
- **정직성**: 미실행 분석 0건이 "완료"로 표시됨.
- **동작**: n8n 꺼진 상태에서 `collect all` → 대시보드 갱신 성공.
- **품질**: Pytest 통과, Playwright 스모크(주요 화면 로드·필터·내보내기) 통과, 콘솔 오류 0.
- **최종 질문 답변**: "미해결 고객 문제 + 우선 개발 후보" 또는 근거 부족 시 "인터뷰·실험 계획".

## 20. AI PM이 직접 할 일

1. 본 제안 승인/수정 (특히 기술 스택, n8n 시작일).
2. **"우리 기업" 가상 프로필** 정의 (규모, 제품, 전략 목표) — 기회 평가의 기준.
3. GitHub 저장소 공개/비공개 결정, GitHub PAT 발급(읽기 전용, `.env`에 직접 입력).
4. SEC User-Agent용 연락처 표기 방식 결정.
5. Artificial Analysis 무료 키 발급 여부.
6. Codex 위임이 안 될 경우 요청서를 Codex에서 직접 실행.
7. Day 7 분류 샘플 검수, Day 11 기회 후보 검토 (HITL).
8. 유료 API 호출 승인 여부.

---

## 부록: 사용할 AI 기능·차트 매핑 (규칙 21-3 보고용)

| AI 기능 | 적용 위치 |
|---|---|
| LLM · 구조화 출력 | 피드백 카테고리·심각도 분류(JSON 스키마) — Codex |
| HITL | 분류 수정, 기회 점수 입력, 의사결정 승인 |
| Multi Agent · 에이전트 오케스트레이션 | Claude Code(개발) ↔ Codex(분석) 요청서 기반 위임 |
| 그라운딩 | 모든 결론 ↔ `record`/원문 URL 연결 |
| 가드레일 · 프롬프트 인젝션 방어 | 외부 텍스트를 데이터로만 처리, 출력 스키마 검증 |
| 골든셋 · Evals | Model Evaluation 자체 평가셋 |
| 관측성 | `analysis_run`(모델·실행일·조건·상태) |
| Validation | import 시 스키마·출처·중복 검증 |
| 합성 데이터 | Enterprise 시뮬레이션 가정값만 (H/G 등급 표시) |
| ❌ RAG·벡터 DB·임베딩 | 파일럿 데이터량(수백 건)에선 SQL 필터로 충분. 수천 건+ 또는 자연어 질의 필요 시 도입 |

| 차트 | 적용 위치 |
|---|---|
| Comparison Chart / Table Chart | 기능 매트릭스 |
| Stepped Line Graph · Grouped Bar | 가격 변경 · 요금제 비교 |
| Timeline | 릴리스 · 투자 타임라인 |
| Pareto Chart · Horizontal Bar | 고객 문제 우선순위 |
| Heat Map | 카테고리 × 제품 |
| Scatter Plot + Pareto Frontier | 모델 성능 vs 가격 |
| Dumbbell Plot | 두 제품 지표 비교 |
| Bullet Graph | 데이터 목표 대비 충족률 |
| Horizontal Bar (토네이도) | 가중치 민감도 |
| Matrix(Impact vs Effort) | 기회 비교 |
| Waterfall | TCO · 비용 구조 (Phase 4) |
| Line Graph | SEC 재무 추이, 논문 증가 |
| Gantt Chart | 로드맵 |
