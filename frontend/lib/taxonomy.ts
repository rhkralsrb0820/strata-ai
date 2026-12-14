// T-001 classification taxonomy (keys must match ai/tasks/T-001.schema.json).
export const CATEGORY: Record<string, string> = {
  auth_billing: "인증·요금·사용량 한도",
  install_env: "설치·환경 호환",
  crash_hang: "크래시·멈춤",
  performance: "성능",
  output_quality: "응답·코드 품질",
  tool_execution: "명령·편집·권한 실행",
  context_session: "컨텍스트·세션",
  integration: "IDE·git·MCP 연동",
  ui_ux: "화면·UX",
  feature_request: "기능 요청",
};

export const SEVERITY: Record<number, string> = {
  4: "4 사용 불가·데이터 손실",
  3: "3 핵심 기능 실패",
  2: "2 일부 실패·우회 가능",
  1: "1 불편·요청",
};

export const REVIEW: Record<string, string> = {
  unreviewed: "미검토", confirmed: "AI 판정 확인", corrected: "PM 수정", excluded: "제외",
};
