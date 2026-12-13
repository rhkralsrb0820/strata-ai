# STRATA AI — PRD v0.2 (최종 승인 대기)

작성일: 2026-12-13 · 기준: `proposal-v0.1.md` + AI PM 결정(2026-12-13) · 상태: **코드 미작성**

> ✅ 이 세션에서 직접 확인 · ⚠️ 확인 필요 · (G) 사용자 가정 데이터

---

## 0. v0.1 → v0.2 변경 요약

| # | 변경 | 영향 |
|---|---|---|
| 1 | 가상 기업 **STRATA Intelligence** 프로필 추가 (G) | Company Profile 화면 신설(Settings 하위), 기회 점수·시뮬레이션 기준 |
| 2 | 분석 질문 변경: "6개월·3억 원으로 무엇을 만들까" + 후보 A~E | Opportunity 화면이 후보 5개 고정 비교 |
| 3 | 경쟁사 3분류 (직접 / 인접 / 기술 공급자) | `relation.type`에 반영 |
| 4 | **Anthropic 상장** (2026-11-19, Nasdaq: ANT) ✅ | Financial A에 Anthropic 추가, "비상장" 전제 삭제 |
| 5 | Financial 3영역 (상장사 / 비상장 투자 / 내부 시뮬레이션) | **Basic ROI Simulation이 MVP 필수로 승격** |
| 6 | 고객 피드백: VS Code 이슈, 2026-09-01~11-30, 제품당 50건+ | 수집기 조건 확정, 월별 균형 표본 |
| 7 | 개인정보 제거 규칙 추가 | 수집 단계에서 처리 |
| 8 | GitHub PAT 불필요 | `gh` CLI 로그인 토큰 재사용 ✅ |

---

## 1. 우리 기업 프로필 (전부 G등급, 화면에서 수정 가능)

| 항목 | 값 |
|---|---|
| 회사 | STRATA Intelligence (2024 설립, 서울, Series A, 45명) |
| 산업 | Enterprise AI Productivity & Decision Intelligence |
| ARR | KRW 1.8B · 고객사 30 |
| 누적 투자 / 현금 | KRW 8B / KRW 4.5B |
| 월 순소진 / Runway | KRW 250M / 18개월 |
| 타깃 | 한·일·동남아, 직원 100~3,000명 기업 |
| 신규 투자 조건 | KRW 300M, 6개월, B2B SaaS, 결정권자 CEO·CTO·CFO·AI PM |

**현재 역량** (후보별 "보유 역량 재사용도" 산정에 사용)

| 역량 | 상태 |
|---|---|
| 기업용 챗봇 · 사내 문서 검색 · 문서 요약 · GPT/Claude 연동 | 운영 중 |
| 사용자 권한 관리 | 기본 |
| 업무 데이터 분석 | 초기 |
| 워크플로 자동화 | 제한적 |
| 모델 평가 · 사내 AI 앱 마켓 · 부서 간 재사용 · AI ROI 분석 · 에이전트 관리 | 없음 |

참고: 프로필상 4.5B ÷ 250M = 18개월로 Runway 수치는 서로 맞음. 신규 투자 300M를 6개월에 집행하면 월 50M 추가 소진 → **시뮬레이션 기본값에서 Runway는 약 15개월** (4.5B ÷ 300M). 신규 제품 매출이 없다는 가정이며, 이 계산은 화면에 공식과 함께 표시.

## 2. 사업 가설과 검증 데이터의 범위 (중요)

7개 가설 문제(중복 개발, 부서 간 공유, 품질 검증, AI 비용 관리, 데이터 접근 권한, 유지보수·인수인계, 투자 효과 측정)는 **가설**로 저장하고, 각 문제에 연결된 근거 수를 표시.

**미리 알려드릴 한계**: 확정된 원천 데이터(Codex·Claude Code VS Code 이슈)는 **개별 개발자가 코딩 도구를 쓰며 겪는 문제**를 보여줌. 따라서:

| 후보 | 이번 데이터로 검증 가능한 정도 |
|---|---|
| A. Enterprise AI Coding Workspace | **높음** — 직접 근거 |
| D. AI Model Evaluation Platform | 중간 — 품질·비용·모델 선택 관련 이슈가 있을 경우 |
| E. Enterprise AI Governance | 낮음~중간 — 권한·보안·비용 통제 이슈 일부 |
| B. AI Workflow Automation | 낮음 — 다른 데이터 소스 필요 |
| C. Internal AI App Marketplace | **매우 낮음** — 공개 데이터로 직접 검증 어려움 |

→ B·C는 "근거 부족 → 추가 검증 필요(고객 인터뷰·실험 계획)"로 나올 가능성이 높음. 억지로 점수를 채우지 않고 **데이터 충족률**로 드러냄. 후속 단계에서 소스 추가(예: 해당 제품군 공개 이슈·커뮤니티) 여부는 PM이 결정.

## 3. 경쟁사 구조

`relation(type = direct_competitor | adjacent_competitor | tech_supplier)` 로 후보별 관리.

| 후보 | 경쟁사 후보 (⚠️ 전부 가설 — 공식 자료로 기능·가격 확인 후 등록) |
|---|---|
| A | 직접: GitHub Copilot, Cursor · 인접/기술 공급자: OpenAI Codex, Claude Code |
| B | 직접: n8n, Zapier, Microsoft Power Automate |
| C | 직접: Microsoft Copilot Studio 등 사내 에이전트·앱 공유 기능 |
| D | 직접: LangSmith, Braintrust, Langfuse · 정보원: Artificial Analysis |
| E | 직접: 엔터프라이즈 AI 거버넌스 제품군 (Day 6에 공식 자료로 목록 확정) |

OpenAI·Anthropic은 대부분 후보에서 **기술 공급자**(우리가 쓰는 모델)이자 A에서는 경쟁사. 파일럿의 상세 기능 비교는 Codex vs Claude Code만, 나머지는 경쟁사 목록 + 공식 URL 수준.

## 4. 기회 평가 (후보 A~E)

- 6개 기준 × 1~5점, 기본 가중치 25/20/15/15/15/10, 슬라이더로 변경 → 순위 즉시 재계산.
- 결측 = `NULL` (0점 아님). 가중합은 **채워진 기준만으로 정규화**하고 충족률을 옆에 표시 → 결측이 많은 후보가 높은 순위에 올라가면 경고 배지.
- **Financial Feasibility 점수는 내부 시뮬레이션 결과(§6-C)와 연결** (예: Base 시나리오 회수기간 기준 점수 구간 — 구간은 PM이 Day 11에 승인).
- **Strategic Alignment**는 현재 역량 재사용도 + 타깃 시장 적합도 (근거 등급 G).
- 표시: 근거 레코드, 충족률, 신뢰 수준, 가정, 미검증 항목, 민감도(토네이도), 순위 역전 조건.

## 5. 고객 피드백 수집 (확정 조건)

### 5.1 실측 가능량 ✅ (2026-12-13, GitHub Search API)

| 월 | Codex `label:extension` | Claude Code `area:vscode / platform:vscode / vscode` |
|---|---|---|
| 2026-09 | 184 | 570 |
| 2026-10 | 308 | 452 |
| 2026-11 | 144 | 344 |

키워드("vscode" OR "vs code") 검색은 본문 언급까지 잡혀 부정확 → **라벨 기준 수집**. 단, 두 저장소의 라벨 체계가 다르다는 점을 한계로 표시.

### 5.2 표본 설계
- 제품 × 월 = 6칸, 칸당 **20건** 목표 → 제품당 60, 총 120 (목표 100 + 중복 제거·제외 여유).
- 칸 안에서 무작위 추출(시드 고정, 재현 가능). 반응 많은 이슈만 고르는 편향 방지.
- `is:issue`만, PR 제외. 봇 생성 이슈 제외.

### 5.3 저장 필드
Issue ID, Product, Created/Updated, Title, Description, Status, Labels, Comments Count, Reactions, Source URL, Duplicate Status, Pain Category, Estimated Severity, Review Status + 공통 거버넌스 필드(수집일, 등급 D 등).

### 5.4 개인정보·민감정보 제거
- 작성자 로그인·아바타 **저장 안 함**.
- 본문에서 이메일, API 키·토큰 패턴, 사용자 홈 경로(`C:\Users\<name>`, `/home/<name>`), IP를 마스킹.
- 원문 링크는 유지 (공개 원문 확인용).
- 본문은 데이터로만 취급, 분석 지시로 해석 금지.

### 5.5 분류 (Codex 위임 + HITL)
Claude Code가 요청서·JSON 스키마 작성 → Codex 분류(카테고리 10종 + 심각도 1~4 + 근거 문장 + 확신도) → import 검증 → PM 검토 화면에서 수정 → `change_log` 기록. 분류 결과에 가설 문제 7개 중 어떤 것과 관련 있는지 태그 추가.

## 6. Financial Intelligence

### A. 상장사 재무 — Anthropic, Microsoft, Alphabet, Meta
- **Anthropic ✅**: 공식 발표(anthropic.com/news/ipo-close, 2026-11-20 게시)에서 확인한 내용 — 2026-11-19 Nasdaq Global Select 상장, 종목코드 "ANT", 주당 $83.00, 1,127,000,000주, IPO 총액 약 $93.5B(회사 수령 약 $91.6B), 동시 사모(Class N) 약 $26.0B, SEC 등록 효력 발생 2026-11-18.
- **Anthropic S-1/A ⚠️**: SEC 문서(CIK 2130357, 접수번호 0001628280-26-068676)는 10MB를 넘어 웹 조회 도구로 열지 못함. **Day 1에 SEC 규정 User-Agent로 직접 내려받아** 연간·중간 기간, 매출·순손익, 제품별 매출 공개 여부를 확인. 확인 전까지 수치 표시 없음.
- 상장 직후라 첫 10-Q가 아직 없을 수 있음 → 공개된 기간만 표시.
- MSFT·GOOGL·META: EDGAR XBRL companyfacts. 회사 전체 매출 ≠ AI 제품 매출 (분리 표기).
- 연간·중간 실적 구분, 통화·회계기간·보고 기준 표기.

### B. 비상장 투자 — OpenAI 등
공식 투자 발표·기업가치만, 날짜·출처 포함 타임라인. 언론 보도는 E등급으로 별도 표시. 재무제표 추정 금지.

### C. 내부 사업 시뮬레이션 (MVP 필수, 전부 G등급)
입력: 개발비, 월 운영비, 고객당 월 AI API 비용, 고객당 월 매출(ARPA), 고객당 기타 변동비, CAC, 월 이탈률, 월 신규 고객 수, 시나리오 3종.

```
고객수[t]     = 고객수[t-1] × (1 - 이탈률) + 신규[t]           (t는 출시 후 월)
매출[t]       = 고객수[t] × ARPA
변동비[t]     = 고객수[t] × (API비 + 기타 변동비)
공헌이익[t]   = 매출[t] - 변동비[t] - 운영비 - 신규[t] × CAC
누적손익[t]   = -개발비 + Σ 공헌이익
손익분기 월   = 누적손익 ≥ 0 이 되는 첫 t (기간 내 없으면 "기간 내 미달")
ROI(기간)     = 누적손익[T] / (개발비 + Σ 운영비 + Σ CAC 지출)
Runway[t]     = 남은 현금 / (기존 순소진 + 신규 사업 월 순지출)
```
- 개발 6개월 동안은 매출 0, 이후 월별 계산 (기본 24개월).
- Conservative / Base / Optimistic: 같은 공식에 입력값만 다르게. 기본값은 **PM이 입력** (제가 시장 수치를 지어내지 않음). 화면에는 예시값임을 표시.
- 출력: 시나리오별 누적손익 Line, 손익분기 월, 회수기간, Runway 변화, 비용 구조 Waterfall.
- 계산식은 Pytest로 손 계산 예제와 대조.

## 7. MVP 범위 및 우선순위

| 우선순위 | 기능 | 축소 가능? |
|---|---|---|
| P0 | Data Source Verification (소스 목록·상태·건수·한계) | 불가 |
| P0 | Customer Voice (수집·분류·HITL·Pareto·히트맵) | 불가 |
| P0 | Competitive Intelligence (Codex vs Claude Code 기능·가격·릴리스) | 불가 |
| P0 | Opportunity Scoring (A~E, 가중치, 민감도) | 불가 |
| P0 | Basic ROI Simulation + Company Profile | 불가 |
| P0 | Executive Overview | 불가 |
| P0 | Strategy Session + Decision Record + MD/PDF 내보내기 | 불가 |
| P0 | AI Model Comparison (공개 지표 + 평가셋 작성·수동 응답 등록) | 불가 |
| P1 | Financial A·B 전용 화면 | **공개 범위 표로 축소 가능** |
| P1 | Technology Trends 화면 | **주요 동향 목록으로 축소 가능** |
| P1 | n8n WF01·02 | 시간 부족 시 JSON만 + UNVERIFIED |
| 후속 | 실시간 갱신, 고급 재무 분석, 영어 UI, 인증, 클라우드 배포(K8s), RAG | — |

## 8. 14일 개발 계획 (v0.2)

| Day | 작업 | PM 확인 |
|---|---|---|
| 1 | 저장소 구조, **S-1/A 다운로드·확인**, 소스 레지스트리, Codex 모델 접근 확인 | ✔ |
| 2 | SQLite 스키마, 시드(개체·관계·STRATA 프로필 G·후보 A~E·가설 7개) | |
| 3 | GitHub 이슈 수집기 (라벨·기간·층화 표본·PII 마스킹) + 릴리스/CHANGELOG | ✔ 표본 120건 |
| 4 | SEC 재무(4사)·OpenAI 공식 투자 발표·arXiv/HF 수집, 가격·기능 수동 입력 | |
| 5 | Next.js 골격, 내비, 다크 모드, 필터, 로딩·빈·오류 상태, Data Sources 화면 | ✔ |
| 6 | Competitive 화면 + 후보별 경쟁사 목록(공식 URL) | |
| 7 | Codex 분류 요청 → import → HITL 검토 화면 | ✔ 분류 검수 |
| 8 | Customer Voice 차트 · **n8n 체험 시작** · WF01·02 | |
| 9 | Model Comparison (공개 지표 + 평가셋) | |
| 10 | Financial A·B · Trends (축소 가능) | |
| 11 | Company Profile 편집 + **ROI Simulation** + Opportunity Scoring | ✔ 시뮬레이션 입력값·점수 구간 |
| 12 | Executive Overview · Strategy Session · Decision Record · 내보내기 | |
| 13 | GitHub Actions 대체 자동화, n8n 없이 갱신 검증 | |
| 14 | Pytest·Playwright·반응형·수치 대조, QA 보고(수행/미수행 구분) | ✔ |

변경점: v0.1의 Day 11에 시뮬레이션이 추가돼 가장 무거운 날이 됨 → **Day 10을 축소안으로 미리 계획**하는 것을 권장.

## 9. AI PM 평가 기준 대응

| # | 기준 | 증명 방법 |
|---|---|---|
| 1 | 실제 공개 데이터로 시작 | Data Sources 화면의 실측 건수·수집일 |
| 2 | 원본 ↔ 결과 추적 | 모든 차트·결론 → 레코드 → 원문 URL (2클릭) |
| 3 | 경쟁 기능 격차 | Codex vs Claude Code 매트릭스 + 미해결 이슈 카테고리 |
| 4 | 고객 문제 기반 기회 | 후보별 근거 이슈 수·심각도, 충족률 |
| 5 | 경제성 시뮬레이션 | ROI Simulation 3시나리오 |
| 6 | 기술 실현 가능성 | 모델 비교(성능·비용) + 현재 역량 재사용도 |
| 7 | 투자 결정 가능 | Decision Record (Invest/Pilot/Research/Hold/Stop) |
| 8 | n8n 이후 운영 | n8n 미사용 상태로 `collect all` → 갱신 테스트 |
| 9 | 타 산업 확장 | 개체·관계·레코드가 산업 무관 구조, 산업은 데이터로만 추가 |

## 10. 비용·승인

현재 계획의 추가 비용: **0원**. 아래는 사용 전 반드시 승인 요청:
- OpenAI / Anthropic API 직접 호출 (분류는 Codex 세션으로 대체)
- n8n 유료 플랜 (체험 종료 후)
- GitHub Actions 비공개 저장소 무료 분량 초과
- 모든 호스팅·클라우드 배포
- 유료 데이터·리뷰 플랫폼

## 11. AI 기능·차트 사용 보고 (규칙 21-3)

v0.1 부록 + 추가:
| 추가 항목 | 위치 |
|---|---|
| 구조화 출력 + HITL | 이슈 분류에 가설 문제 태그 추가 |
| Line Graph | 시나리오별 누적손익 |
| Waterfall Chart | 시뮬레이션 비용 구조 |
| Horizontal Bar (토네이도) | 가중치·시뮬레이션 입력 민감도 |
| Heat Map | 후보 A~E × 6개 기준 점수 (결측 칸은 빗금) |
| Matrix Diagram | 후보 × 경쟁사 3분류 |
| Bullet Graph | 제품·월별 표본 목표 대비 확보량 |
