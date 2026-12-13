# Data Source Registry

마지막 확인: 2026-12-13 (Day 1, 실제 호출 결과) · ✅ 응답 확인 · ⏳ 대기 · ⚠️ 제약 있음

| 소스 | 모듈 | 접근 | 결과 (2026-12-13) | 제약 / 조치 | 등급 |
|---|---|---|---|---|---|
| GitHub REST/Search API | 01·02 | `gh` 로그인 토큰 | ✅ core 5,000/h, search 30/min | PAT 불필요 | A/D |
| `openai/codex` Issues | 02 | label `extension` | ✅ 9월 184 · 10월 308 · 11월 144 | 라벨 체계가 Claude Code와 다름 | D |
| `anthropics/claude-code` Issues | 02 | label `area:vscode`·`platform:vscode`·`vscode` | ✅ 9월 570 · 10월 452 · 11월 344 | 〃 | D |
| SEC EDGAR | 04 | `SEC_USER_AGENT`, 최대 5 req/s | ✅ 다운로드 성공 | 원본은 `data/raw/sec/` (git 제외) | A |
| Anthropic IPO 공식 발표 | 04 | anthropic.com/news/ipo-close | ✅ 2026-11-19 Nasdaq "ANT" | — | A |
| Anthropic S-1/A (CIK 2130357) | 04 | SEC 직접 다운로드 (14.3MB) | ✅ 요약 재무(백만 달러): 매출 FY23 41 · FY24 386 · FY25 4,585 · 9M25 2,545 · 9M26 33,242 / 순손실 FY23 (1,531) · FY24 (8,309) · FY25 (41,965) · 9M25 (25,107) · 9M26 (104,039) | 연간=감사, 9개월=미감사. 순손실 주석(2) 미확인. **제품별 매출 표기 없음**(Claude Code 언급 50회, 매출 분해 아님) | A |
| Anthropic 이후 공시 | 04 | data.sec.gov submissions | ✅ 424B4(11-19), 8-K(11-25). 10-Q 아직 없음 | 첫 10-Q 나오면 추가 | A |
| Hacker News (Algolia) | 02 | 키 없음 | ✅ HTTP 200 | — | D |
| Stack Exchange | 02 | 키 없음 | ✅ HTTP 200 | 무키 일일 한도 | D |
| arXiv API | 05 | 키 없음, **https** | ✅ (http는 301 → https 사용) | 요청 간 3초 | C |
| Hugging Face Hub | 05 | 키 없음 | ✅ HTTP 200 | — | C |
| OpenAlex | 05 | `OPENALEX_API_KEY` | ✅ 무료 키 발급(2026-12-13), **PM 이메일 링크 클릭 후 활성화** (기한 2026-12-20) | 활성화 후 일 $1 무료 예산, 과금 없음 | C |
| Artificial Analysis | 03 | `ARTIFICIAL_ANALYSIS_API_KEY` (`x-api-key`) | ⏳ PM 가입·키 발급 대기 | 무료: 일 100회, `/api/v2/language/models/free`, **내부 용도만·재배포 금지·출처 표기 필수**. 공개 포트폴리오 화면에 표시하면 외부 사용에 해당할 수 있음 → 공개 시 수치를 직접 노출하지 않거나 공식 문서 수치로 대체 | B |
| openai.com / anthropic.com / claude.com | 01 | 수동 입력 | ✅ robots.txt 전체 허용 (openai.com은 `/microsoft-for-startups/`만 차단) | 그래도 가격·기능은 수동 입력 + URL·확인일 | A |

## AI 실행 환경

| 항목 | 결과 |
|---|---|
| Codex CLI | ✅ 0.177.3 (2026-12-13 업데이트), ChatGPT 계정 인증 |
| GPT-6.3 Astra | ✅ 0.177.3 업데이트 후 실행 확인. 이전(0.169.0) 서버 응답 "The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account." (CLI 0.169.0, 카탈로그에 모델 없음. 최신 0.177.3에서 기본 카탈로그 추가됨 → 업데이트로 해결) |
| GPT-6.2 Astra | ✅ 실행 확인 (Codex 기본 설정 모델) |

## Day 3 수집 결과 (2026-12-13)

| 데이터 | 결과 | 비고 |
|---|---|---|
| VS Code 이슈 표본 | 120건 = 제품 2 × 월 3 × 20건 (시드 20261213 무작위) | 모집단: Codex 184/308/144, Claude Code 570/452/344. 봇 0건 |
| 상태 | open 63 · closed 57 · 중복 표시 10 | 중복 = `state_reason=duplicate` 또는 duplicate 라벨 |
| 개인정보 | 작성자 미저장, 이메일·키·사용자 경로·IP·@멘션 마스킹. 잔존 검사 0건 | 원문(`issues.jsonl`)은 **공개 repo에 올리지 않음** — 제3자 게시물 재배포 회피, 수집기로 재생성 |
| 릴리스 (정식만) | Codex 38 · Claude Code 68 | 프리릴리스(Codex 알파 248건) 제외 |

## Day 4 수집 결과 (2026-12-13)

| 데이터 | 결과 | 비고 |
|---|---|---|
| SEC XBRL (MSFT·GOOGL·META) | 161건: 매출·매출총이익·영업이익·순이익·R&D는 연간 3년 + 최근 8분기, Capex·영업현금흐름은 **연간만** (10-Q 현금흐름은 연초 누적치라 3개월 값이 1분기뿐) | 최신: MSFT FY2026(6월 결산)·Q 2026-09, GOOGL/META FY2025·Q 2026-09. 회사 전체 수치(AI 제품 매출 아님). Meta·Alphabet은 GrossProfit 미공시 |
| FCF (가공) | 9건(연간) = 영업현금흐름 − Capex | layer=processed, 회사 자체 FCF 정의와 다를 수 있음 |
| Anthropic 최종 투자설명서 424B4 (2026-11-19) | 10건: 매출·순손실 × FY23/24/25, 9M25/9M26 | S-1/A 3회(11-02·11-10·11-17)와 수치 동일 확인. 연간=감사, 9개월=미감사 |
| OpenAI 공식 발표 (openai.com) | 5건(재편은 재단·MS 지분 2건으로 분리): 2024-10 $6.6B@$157B, 2024-10 $4B 신용한도, 2025-03 $40B@$300B, 2025-10 재편(재단 26%≈$130B, MS≈27%) | RSS 1,459건 키워드 검색 + 원문 인용. 2026년 투자 발표는 발견 못함. 언론 보도·추정치 미사용 |
| 가격 (공식 페이지 원문) | Codex 플랜 7 · Claude Code 플랜 9 · API 단가 5개 모델 | `data/sources/manual/facts.csv`, 원문 인용 포함, 상태 unverified → PM 확인 필요 |
| arXiv | 키워드 일치 1,413건 중 최신 100건 저장 | 키워드가 넓음(관심도 지표, 채택률 아님) |
| Hugging Face | "coder" 상위 500(좋아요순) 중 기간 내 생성 58개 | 좋아요 = 관심도 지표만 |

## 검증 (hallucination 점검) — `python automation/python/verify.py`

모든 저장 레코드를 출처에서 **다시 받아** 대조. 결과: `data/sources/verification.json`.

| 대상 | 방법 | 2026-12-13 결과 |
|---|---|---|
| 수동 입력 36건 | 공식 페이지에서 인용문 글자 단위 일치 + 수치가 인용문 안에 있는지 | 첫 실행 4건 불일치(인용 표기 차이·문장 결합) → 원문 그대로로 수정 후 통과 |
| SEC XBRL 161 + FCF 9 | SEC에서 새로 받은 companyfacts와 개념·기간·접수번호·값 일치, FCF 재계산 | 첫 실행에서 **DEF 14A(주총 안내서) 값 9건 발견** → 10-K/10-Q만 허용하도록 수정 후 통과. Day 5 화면 점검 중 현금흐름 '분기' 값이 2019~2026 1분기들로 채워진 것 발견 → 현금흐름은 연간만 |
| Anthropic 10건 | 최종 424B4 표에 해당 숫자 존재 + IPO 문장 + SEC 종목코드 | 통과 |
| GitHub 이슈 120 + 릴리스 106 | API 재조회: URL·제목·작성일·기간·라벨·PR 여부·태그·게시일 | 통과 |
| arXiv 100 + HF 58 | arXiv id 일괄 재조회(제목 일치), HF 모델 존재 확인 | 통과 |
| 무결성 규칙 7개 | 합성(H) 0, 가정(G)은 STRATA만, 출처 없는 원본 0, AI 결과·평가·점수 0 | 통과 |

## Day 6 수집 결과 (2026-12-13)

| 데이터 | 결과 | 비고 |
|---|---|---|
| 기능 비교 | 24개 기능 × 2제품 → 45건 (`data/sources/manual/features.csv`) | 근거 = 공식 문서 색인(llms.txt)의 페이지 제목·설명 원문. 빈 칸 3개(Codex: JetBrains·에이전트 팀, Claude Code: Linear)는 "색인에 없음"이지 미지원이 아님 |
| 가격 수정 | `Claude Code · Free $0` 삭제 | 가격표 원문상 Free 기능 목록에 Claude Code 없음, Pro부터 표기 → 제품 귀속 오류였음 |
