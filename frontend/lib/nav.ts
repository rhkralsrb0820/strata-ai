// Main navigation (PRD §14). `day` = planned pilot day; null = post-pilot.
export const NAV = [
  { href: "/", no: "01", ko: "경영진 개요", en: "Executive Overview", day: 12 },
  { href: "/companies", no: "02", ko: "기업 탐색", en: "Company Explorer", day: null },
  { href: "/competitive", no: "03", ko: "경쟁 인텔리전스", en: "Competitive Intelligence", day: 6 },
  { href: "/customer-voice", no: "04", ko: "고객의 목소리", en: "Customer Voice", day: 7 },
  { href: "/models", no: "05", ko: "AI 모델 평가", en: "AI Model Evaluation", day: 9 },
  { href: "/financial", no: "06", ko: "재무 인텔리전스", en: "Financial Intelligence", day: 10 },
  { href: "/trends", no: "07", ko: "기술 트렌드", en: "Technology Trends", day: 10 },
  { href: "/opportunities", no: "08", ko: "기회 분석", en: "Opportunity Analysis", day: 11 },
  { href: "/strategy", no: "09", ko: "전략 세션", en: "Strategy Session", day: 12 },
  { href: "/reports", no: "10", ko: "보고서", en: "Reports", day: 12 },
  { href: "/data-sources", no: "11", ko: "데이터 소스", en: "Data Sources", day: 5 },
  { href: "/settings", no: "12", ko: "설정", en: "Settings", day: 11 },
] as const;

export const EVIDENCE: Record<string, string> = {
  A: "공식 1차 출처",
  B: "독립 평가",
  C: "검증된 공개 데이터",
  D: "사용자 생성 피드백",
  E: "언론 보도",
  F: "AI 생성 분석",
  G: "사용자 가정",
  H: "합성 데이터",
};
