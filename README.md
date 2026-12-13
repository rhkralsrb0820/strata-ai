# STRATA AI

AI 시장·전략 인텔리전스 플랫폼 (AI PM 포트폴리오 파일럿). 요구사항은 [product/PRD.md](product/PRD.md).

## 설정
1. `.env.example`을 `.env`로 복사하고 `SEC_USER_AGENT="STRATA AI <영문 이름> <이메일>"` 입력 (`.env`는 git 제외).
2. GitHub 접근은 `gh auth login` 토큰 사용.
3. 테스트: `python -m pytest -q tests`
