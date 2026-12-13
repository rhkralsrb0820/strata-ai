import { readFile } from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import type { EChartsOption } from "echarts";
import { query } from "@/lib/db";
import Chart from "@/components/Chart";
import { Empty, Panel, PageHeader, Skeleton } from "@/components/ui";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const PRODUCTS = [
  { id: "pr:codex", name: "OpenAI Codex", company: "co:openai" },
  { id: "pr:claude-code", name: "Claude Code", company: "co:anthropic" },
];
const PLAN_LABEL: Record<string, string> = {
  free: "Free", go: "Go", plus: "Plus", pro: "Pro(최저)", pro_monthly: "Pro", pro_annual: "Pro(연간)", max: "Max", ultra: "Ultra",
  business_annual: "Business(연간)", business_monthly: "Business(월간)", team_standard_annual: "Team 표준(연간)",
  team_standard_monthly: "Team 표준(월간)", team_premium_annual: "Team 프리미엄(연간)", enterprise: "Enterprise",
};

export default function Competitive({ searchParams }: PageProps<"/competitive">) {
  return (
    <>
      <PageHeader no="03" title="경쟁 인텔리전스" en="Competitive Intelligence" />
      <Suspense fallback={<Skeleton rows={4} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const products = PRODUCTS.filter((p) => (!one(sp.product) || p.id === one(sp.product)) && (!one(sp.company) || p.company === one(sp.company)));
  if (!products.length) return <Empty title="선택한 필터에 해당하는 비교 대상이 없습니다">파일럿 비교 대상은 OpenAI Codex와 Claude Code입니다.</Empty>;
  const ids = products.map((p) => p.id);
  const inIds = ids.map(() => "?").join(",");
  const from = one(sp.from) || "2026-09-01", to = one(sp.to) || "2026-11-30";

  const [features, plans, api, releases] = await Promise.all([
    query<{ entity_id: string; category: string; source_url: string; methodology: string }>(
      `SELECT entity_id, category, source_url, methodology FROM record WHERE category LIKE 'feature.%' AND entity_id IN (${inIds})`, ...ids),
    query<{ entity_id: string; category: string; normalized_value: number; original_value: string; validation_status: string; source_url: string }>(
      `SELECT entity_id, category, normalized_value, original_value, validation_status, source_url FROM record
       WHERE category LIKE 'pricing.plan.%' AND normalized_value IS NOT NULL AND validation_status != 'rejected' AND entity_id IN (${inIds})`, ...ids),
    query<{ model: string; dev: string; category: string; v: number; validation_status: string }>(
      `SELECT e.name AS model, r2.to_id AS dev, r.category, r.normalized_value AS v, r.validation_status FROM record r
       JOIN entity e ON e.id = r.entity_id JOIN relation r2 ON r2.from_id = r.entity_id AND r2.type = 'developed_by'
       WHERE r.category LIKE 'pricing.api.%' AND r.validation_status != 'rejected' AND r2.to_id IN (${products.map(() => "?").join(",")})
       ORDER BY e.name`, ...products.map((p) => p.company)),
    query<{ entity_id: string; week: string; n: number }>(
      `SELECT entity_id, date(published_at, 'weekday 1', '-7 days') AS week, count(*) AS n FROM record
       WHERE category = 'release' AND entity_id IN (${inIds}) AND substr(published_at,1,10) BETWEEN ? AND ?
       GROUP BY 1, 2 ORDER BY 2`, ...ids, from, to),
  ]);

  const featureRows = await readFeatureMap();
  const has = (pid: string, key: string) => features.find((f) => f.entity_id === pid && f.category === `feature.${key}`);
  const docCount = (pid: string) => features.filter((f) => f.entity_id === pid).length;
  const pending = [...plans, ...api].filter((r) => r.validation_status === "unverified").length;

  // Release timeline: weekly counts
  const weeks = [...new Set(releases.map((r) => r.week))].sort();
  const relTotal = (pid: string) => releases.filter((r) => r.entity_id === pid).reduce((s, r) => s + r.n, 0);
  const releaseOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    legend: { top: 0 },
    grid: { left: 36, right: 12, top: 32, bottom: 28 },
    xAxis: { type: "category", data: weeks.map((w) => w.slice(5)) },
    yAxis: { type: "value", minInterval: 1, name: "건" },
    series: products.map((p) => ({
      name: p.name, type: "bar", barGap: "10%",
      data: weeks.map((w) => releases.find((r) => r.entity_id === p.id && r.week === w)?.n ?? 0),
    })),
  };

  // Plan prices: dot chart per product, split individual vs team/enterprise (per seat)
  const isTeam = (c: string) => /business|team|enterprise/.test(c);
  const planOption = (team: boolean): EChartsOption => {
    const rows = plans.filter((r) => isTeam(r.category) === team)
      .map((r) => {
        const key = r.category.replace("pricing.plan.", "");
        const product = products.find((p) => p.id === r.entity_id)!;
        return { label: `${product.name.replace("OpenAI ", "")} · ${PLAN_LABEL[key] ?? key}`, pid: r.entity_id, v: r.normalized_value };
      })
      .sort((a, b) => b.v - a.v);
    return {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { top: 0 },
      grid: { left: 150, right: 40, top: 28, bottom: 24 },
      xAxis: { type: "value", name: team ? "USD/좌석/월" : "USD/월" },
      yAxis: { type: "category", data: rows.map((r) => r.label), axisLabel: { fontSize: 11 } },
      series: products.map((p) => ({
        name: p.name, type: "bar", stack: "p", barWidth: 12,
        label: { show: true, position: "right", formatter: "${c}", fontSize: 10 },
        data: rows.map((r) => (r.pid === p.id ? r.v : null)),
      })),
    };
  };

  // API token prices: grouped bars (input / cached input / output)
  const models = [...new Set(api.map((a) => a.model))];
  const apiOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    legend: { top: 0 },
    grid: { left: 44, right: 12, top: 32, bottom: 40 },
    xAxis: { type: "category", data: models, axisLabel: { interval: 0, fontSize: 10 } },
    yAxis: { type: "value", name: "USD/100만 토큰" },
    series: [["input", "입력"], ["cached_input", "캐시 입력"], ["output", "출력"]].map(([k, n]) => ({
      name: n, type: "bar", data: models.map((m) => api.find((a) => a.model === m && a.category === `pricing.api.${k}`)?.v ?? null),
    })),
  };

  return (
    <div className="space-y-5">
      <p className="text-xs text-muted">
        모든 값은 공식 페이지 원문에서 가져왔습니다 (근거 A). 가격 {pending > 0 ? `${pending}건은 PM 확인 대기 중` : "전부 PM 확인 완료"} · 경쟁사 분류(직접/인접/기술 공급자)는 Codex 분석 후 추가됩니다.
      </p>

      <Panel title="기능 비교 매트릭스 — 공식 문서에 전용 페이지가 있는 기능"
        meta={{ period: "2026-12-13 기준", source: "learn.chatgpt.com/llms.txt · code.claude.com/docs/llms.txt", sample: `${featureRows.length}개 기능`,
                method: "공식 문서 색인의 페이지 제목·설명 원문을 근거로 표시 (셀에 마우스를 올리면 원문)",
                limits: "'색인에 없음'은 미지원이 아님 · 품질·성숙도·요금제별 제공 여부는 비교하지 않음" }}>
        <p className="mb-3 text-sm">
          주요 발견: 공식 문서 기준 기능 {products.map((p) => `${p.name} ${docCount(p.id)}/${featureRows.length}`).join(" · ")}.
          {" "}색인에서 한쪽만 확인된 기능 {featureRows.filter((f) => products.length === 2 && !!has(ids[0], f.key) !== !!has(ids[1], f.key)).length}개.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="pb-2 font-normal">구분</th><th className="pb-2 font-normal">기능</th>{products.map((p) => <th key={p.id} className="pb-2 font-normal">{p.name}</th>)}</tr>
            </thead>
            <tbody>
              {featureRows.map((f, i) => (
                <tr key={f.key} className="border-t border-line">
                  <td className="py-1.5 text-xs text-muted">{featureRows[i - 1]?.group === f.group ? "" : f.group}</td>
                  <td className="py-1.5">{f.label}</td>
                  {products.map((p) => {
                    const r = has(p.id, f.key);
                    return (
                      <td key={p.id} className="py-1.5">
                        {r ? (
                          <a href={r.source_url} target="_blank" rel="noreferrer" title={r.methodology.split("Quote: ")[1]}
                             className="inline-flex items-center gap-1 text-good hover:underline">● <span className="text-xs">문서 있음</span></a>
                        ) : <span className="text-xs text-muted">○ 색인에 없음</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="요금제 가격 — 개인"
          meta={{ unit: "USD/월", period: "2026-12-13 기준", source: "learn.chatgpt.com/docs/pricing · claude.com/pricing", method: "공식 가격표 원문 전사",
                  limits: "사용량 한도가 요금제마다 달라 가격만으로 가치 비교 불가 · Codex Pro는 최저 단계($100)만 표시 · Claude Free에는 Claude Code 미포함(가격표상 Pro부터 'Claude Code' 표기)" }}>
          <Chart option={planOption(false)} height={300} label="개인 요금제 월 가격 비교" fileName="plan-prices-individual" />
        </Panel>
        <Panel title="요금제 가격 — 팀·기업 (좌석당)"
          meta={{ unit: "USD/좌석/월", period: "2026-12-13 기준", source: "공식 가격표", method: "공식 가격표 원문 전사",
                  limits: "Enterprise는 사용량 별도(API 단가) · Codex Enterprise는 공개 가격 없음(영업 문의)" }}>
          <Chart option={planOption(true)} height={300} label="팀·기업 요금제 좌석당 월 가격 비교" fileName="plan-prices-team" />
        </Panel>
      </div>

      <Panel title="API 토큰 단가 — 두 회사 주요 모델"
        meta={{ unit: "USD / 100만 토큰", period: "2026-12-13 기준", source: "learn.chatgpt.com/docs/pricing · claude.com/pricing", sample: `${models.length}개 모델`,
                method: "표준 속도·표준 단가", limits: "캐시 입력은 Anthropic=캐시 읽기(5분 TTL) 기준 · 배치·우선 처리 할인 미반영 · 품질 대비 비용은 Day 9 모델 평가에서" }}>
        <Chart option={apiOption} height={260} label="모델별 API 토큰 단가 비교" fileName="api-token-prices" />
      </Panel>

      <Panel title="정식 릴리스 주기 — 주별 릴리스 수"
        meta={{ unit: "건/주", period: `${from} ~ ${to}`, source: "GitHub Releases API", sample: products.map((p) => `${p.name} ${relTotal(p.id)}건`).join(" · "),
                method: "프리릴리스(알파) 제외, 게시일 기준 주(월요일 시작) 집계",
                limits: "릴리스 수 ≠ 기능 개발량 · 두 회사의 릴리스 운영 방식(버전 단위)이 다름" }}>
        {weeks.length ? <Chart option={releaseOption} height={260} label="주별 정식 릴리스 수" fileName="release-cadence" />
          : <p className="text-sm text-muted">선택한 기간에 릴리스가 없습니다.</p>}
      </Panel>
    </div>
  );
}

async function readFeatureMap() {
  const text = await readFile(path.join(process.cwd(), "..", "data", "sources", "manual", "features.csv"), "utf-8");
  return text.trim().split(/\r?\n/).slice(1).map((l) => {
    const [key, label, group] = l.split(",");
    return { key, label, group };
  });
}
