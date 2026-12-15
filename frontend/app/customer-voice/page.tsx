import { Suspense } from "react";
import type { EChartsOption } from "echarts";
import Chart from "@/components/Chart";
import { query } from "@/lib/db";
import { CATEGORY, REVIEW, SEVERITY } from "@/lib/taxonomy";
import { Empty, EvidenceBadge, Panel, PageHeader, Skeleton, fmt } from "@/components/ui";
import { review } from "./actions";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const TABS = [["unreviewed", "미검토"], ["corrected", "PM 수정"], ["confirmed", "확인됨"], ["excluded", "제외"], ["all", "전체"]] as const;

type Issue = {
  id: string; entity_id: string; product: string; source_url: string; title: string; body: string | null;
  created_at: string; comments_count: number; reactions: number; dup_group: string | null;
  category_ai: string | null; severity_ai: number | null; hypothesis_ai: string | null; evidence_ai: string | null;
  confidence_ai: string | null; rationale_ai: string | null; category_human: string | null; severity_human: number | null;
  review_status: string; analysis_run_id: string | null;
};

export default function CustomerVoice({ searchParams }: PageProps<"/customer-voice">) {
  return (
    <>
      <PageHeader no="04" title="고객의 목소리" en="Customer Voice" />
      <Suspense fallback={<Skeleton rows={5} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const where: string[] = [], args: string[] = [];
  if (one(sp.product)) { where.push("f.entity_id = ?"); args.push(one(sp.product)); }
  if (one(sp.company)) { where.push("f.entity_id IN (SELECT from_id FROM relation WHERE type = 'developed_by' AND to_id = ?)"); args.push(one(sp.company)); }
  if (one(sp.from)) { where.push("substr(f.created_at,1,10) >= ?"); args.push(one(sp.from)); }
  if (one(sp.to)) { where.push("substr(f.created_at,1,10) <= ?"); args.push(one(sp.to)); }
  const W = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [[run], issues] = await Promise.all([
    query<{ model: string; run_at: string; status: string; conditions: string }>("SELECT model, run_at, status, conditions FROM analysis_run WHERE id = 'T-001'"),
    query<Issue>(`SELECT f.*, e.name AS product FROM feedback f JOIN entity e ON e.id = f.entity_id ${W} ORDER BY f.created_at`, ...args),
  ]);

  if (!run) {
    return <Empty title="Codex 분류 결과가 아직 없습니다">ai/tasks/T-001.md 요청을 Codex(gpt-6.3-astra)가 실행하고 import한 뒤 검토할 수 있습니다.</Empty>;
  }

  const tab = TABS.some(([k]) => k === one(sp.review)) ? one(sp.review) : "unreviewed";
  const shown = tab === "all" ? issues : issues.filter((i) => i.review_status === tab);
  const count = (s: string) => issues.filter((i) => i.review_status === s).length;
  const judged = count("confirmed") + count("corrected");
  const classified = issues.filter((i) => i.category_ai).length;
  const href = (k: string) => {
    const p = new URLSearchParams(Object.entries(sp).flatMap(([key, v]) => (key === "review" || !one(v) ? [] : [[key, one(v)]])));
    if (k !== "unreviewed") p.set("review", k);
    return `?${p}`;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="표본 이슈" value={fmt(issues.length)} note="VS Code 라벨 · 2026-09~11" />
        <Stat label="AI 분류됨" value={fmt(classified)} note={`검증 거부 ${issues.filter((i) => !i.analysis_run_id).length} · 근거 부족 ${issues.filter((i) => i.analysis_run_id && !i.category_ai).length}`} />
        <Stat label="PM 검토 완료" value={`${judged + count("excluded")}/${issues.length}`} note={`제외 ${count("excluded")}`} />
        <Stat label="AI–PM 일치율" value={judged ? `${Math.round((count("confirmed") / judged) * 100)}%` : "—"} note={judged ? `확인 ${count("confirmed")} · 수정 ${count("corrected")}` : "검토 전"} />
        <Stat label="분류 실행" value={run.status} note={`${run.model} · ${run.run_at.slice(0, 10)}`} />
      </div>

      <Charts issues={issues} />

      <Panel title="분류 검토 (HITL)"
        meta={{ source: "GitHub 공개 이슈 (openai/codex, anthropics/claude-code)", sample: "제품×월 층화 무작위 20건씩", method: "Codex gpt-6.3-astra 분류(T-001) → 인용문 원문 대조 후 import → PM 확인·수정 → change_log 기록", limits: "공개 이슈 수 ≠ 고객 발생률, 댓글 수 ≠ 영향 고객 수. 두 저장소 라벨 체계 다름" }}>
        <nav className="mb-4 flex flex-wrap gap-1 text-xs">
          {TABS.map(([k, label]) => (
            <a key={k} href={href(k)} aria-current={tab === k ? "page" : undefined}
              className={`rounded-md border px-2.5 py-1 ${tab === k ? "border-accent text-accent" : "border-line text-muted hover:text-ink"}`}>
              {label} <span className="num">{k === "all" ? issues.length : count(k)}</span>
            </a>
          ))}
        </nav>
        {shown.length === 0 ? <p className="text-sm text-muted">이 상태의 이슈가 없습니다.</p> : (
          <ul className="divide-y divide-line">
            {shown.map((i) => <IssueRow key={i.id} i={i} />)}
          </ul>
        )}
      </Panel>
    </div>
  );
}

const META_BASE = {
  period: "2026-09-01 ~ 2026-11-30 (생성일)", source: "GitHub 공개 이슈 · Codex gpt-6.3-astra 분류(T-001)",
  limits: "공개 이슈 수 ≠ 고객 발생률 · 표본은 제품당 60건 층화 무작위 · 두 저장소 라벨 체계 다름",
};

/** Customer Voice charts. Label = PM's correction if any, else Codex's; excluded and unclassified issues are left out. */
function Charts({ issues }: { issues: Issue[] }) {
  const rows = issues.filter((i) => i.review_status !== "excluded")
    .map((i) => ({ product: i.product, cat: i.category_human ?? i.category_ai, sev: i.severity_human ?? i.severity_ai }))
    .filter((r): r is { product: string; cat: string; sev: number } => !!r.cat && !!r.sev);
  if (!rows.length) return null;
  const reviewed = issues.filter((i) => i.review_status === "confirmed" || i.review_status === "corrected").length;
  const method = `카테고리·심각도 = PM 수정값 우선, 없으면 AI 판정 (PM 검토 ${reviewed}/${issues.length}건) · 제외·미분류 ${issues.length - rows.length}건 빠짐`;
  const products = [...new Set(rows.map((r) => r.product))].sort();
  const byCat = Object.keys(CATEGORY).map((k) => ({ k, n: rows.filter((r) => r.cat === k).length }))
    .filter((c) => c.n).sort((a, b) => b.n - a.n);
  let cum = 0;
  const cumPct = byCat.map((c) => Math.round(((cum += c.n) / rows.length) * 1000) / 10);

  const pareto: EChartsOption = {
    tooltip: { trigger: "axis" },
    legend: { top: 0 },
    grid: { left: 40, right: 44, top: 32, bottom: 72 },
    xAxis: { type: "category", data: byCat.map((c) => CATEGORY[c.k]), axisLabel: { interval: 0, rotate: 35, fontSize: 10 } },
    yAxis: [{ type: "value", name: "건", minInterval: 1 }, { type: "value", name: "누적 %", max: 100, splitLine: { show: false } }],
    series: [
      { name: "이슈 수", type: "bar", data: byCat.map((c) => c.n), label: { show: true, position: "top", fontSize: 10, color: "var(--muted)", textBorderWidth: 0 } },
      { name: "누적 비율(%)", type: "line", yAxisIndex: 1, data: cumPct, symbolSize: 5 },
    ],
  };

  // Heatmap: share of each product's classified sample (products have equal sample sizes by design, but shares stay comparable under filters)
  const cats = [...byCat].reverse().map((c) => c.k);
  const total = (p: string) => rows.filter((r) => r.product === p).length;
  const cells = products.flatMap((p, x) => cats.map((k, y) => {
    const n = rows.filter((r) => r.product === p && r.cat === k).length;
    return { name: `${p} · ${CATEGORY[k]}`, value: [x, y, n, Math.round((n / total(p)) * 1000) / 10] };
  }));
  const heat: EChartsOption = {
    tooltip: { formatter: "{b}<br/>{@[2]}건 ({@[3]}%)" },
    grid: { left: 130, right: 16, top: 8, bottom: 56 },
    xAxis: { type: "category", data: products, splitArea: { show: true } },
    yAxis: { type: "category", data: cats.map((k) => CATEGORY[k]), axisLabel: { fontSize: 10 } },
    visualMap: { dimension: 3, min: 0, max: Math.max(...cells.map((c) => c.value[3]), 1), calculable: false, orient: "horizontal", left: "center", bottom: 0, itemHeight: 120, text: ["높음", "낮음"] },
    series: [{ type: "heatmap", data: cells, label: { show: true, fontSize: 10, formatter: "{@[2]}", color: "var(--ink)", textBorderWidth: 0 } }],
  };

  const sev: EChartsOption = {
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: { top: 0 },
    grid: { left: 90, right: 16, top: 32, bottom: 24 },
    xAxis: { type: "value", name: "건", minInterval: 1 },
    yAxis: { type: "category", data: products },
    series: [4, 3, 2, 1].map((s) => ({ name: SEVERITY[s], type: "bar" as const, stack: "sev",
      itemStyle: { color: { 4: "var(--bad)", 3: "var(--warn)", 2: "var(--accent)", 1: "var(--muted)" }[s] },
      data: products.map((p) => rows.filter((r) => r.product === p && r.sev === s).length) })),
  };

  return (
    <>
      <Panel title="고객 문제 Pareto — 카테고리별 이슈 수"
        meta={{ ...META_BASE, unit: "건 · 누적 %", sample: `${rows.length}건`, method }}>
        <Chart option={pareto} height={320} label="문제 카테고리별 이슈 수와 누적 비율" fileName="customer-voice-pareto" />
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="카테고리 × 제품 히트맵"
          meta={{ ...META_BASE, unit: "칸 숫자 = 건, 색 = 제품 표본 내 비율(%)", sample: products.map((p) => `${p} ${total(p)}건`).join(" · "), method }}>
          <Chart option={heat} height={340} label="제품별 문제 카테고리 분포 히트맵" fileName="customer-voice-heatmap" />
        </Panel>
        <Panel title="심각도 분포 — 제품별"
          meta={{ ...META_BASE, unit: "건", sample: `${rows.length}건`, method: `${method} · 심각도 4 = 사용 불가·데이터 손실` }}>
          <Chart option={sev} height={340} label="제품별 심각도 분포 누적 막대" fileName="customer-voice-severity" />
        </Panel>
      </div>
    </>
  );
}

function IssueRow({ i }: { i: Issue }) {
  const hyps: string[] = JSON.parse(i.hypothesis_ai || "[]");
  const cat = i.category_human ?? i.category_ai ?? "";
  const sev = i.severity_human ?? i.severity_ai ?? "";
  return (
    <li className="py-4" data-issue={i.id}>
      <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted">
        <span className="font-medium text-ink">{i.product}</span>
        <span className="num">#{i.id.split("#")[1]} · {i.created_at.slice(0, 10)} · 댓글 {i.comments_count} · 반응 {i.reactions}</span>
        <EvidenceBadge cls="D" />
        {i.review_status !== "unreviewed" && <span className="rounded border border-line px-1.5">{REVIEW[i.review_status]}</span>}
      </div>
      <a href={i.source_url} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-medium hover:text-accent hover:underline">{i.title}</a>

      <div className="mt-2 rounded-md bg-sunken p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <EvidenceBadge cls="F" />
          {!i.analysis_run_id
            ? <span className="text-bad">import 검증 거부 (인용문이 원문과 불일치) — PM이 직접 분류</span>
            : i.category_ai
            ? <><span className="font-medium">{CATEGORY[i.category_ai]}</span><span>· 심각도 {SEVERITY[i.severity_ai!]}</span></>
            : <span className="text-warn">근거 부족 — 분류 안 함</span>}
          <span className="text-muted">· 확신도 {i.confidence_ai ?? "—"}</span>
          {hyps.length > 0 && <span className="text-muted">· 가설 {hyps.join(", ")}</span>}
          {i.dup_group && <span className="text-warn">· 중복 후보 #{i.dup_group.split("#")[1]}</span>}
        </div>
        {i.evidence_ai && <blockquote className="mt-2 border-l-2 border-accent pl-2 text-xs">“{i.evidence_ai}”</blockquote>}
        {i.rationale_ai && <p className="mt-1 text-xs text-muted">{i.rationale_ai}</p>}
      </div>

      {i.body && (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-muted hover:text-ink">본문 보기 (개인정보 마스킹)</summary>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md border border-line p-2 font-sans">{i.body}</pre>
        </details>
      )}

      <form action={review} className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <input type="hidden" name="id" value={i.id} />
        <label className="sr-only" htmlFor={`c-${i.id}`}>카테고리</label>
        <select id={`c-${i.id}`} name="category" defaultValue={cat} className="rounded-md border border-line bg-panel px-2 py-1">
          <option value="">카테고리 선택</option>
          {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="sr-only" htmlFor={`s-${i.id}`}>심각도</label>
        <select id={`s-${i.id}`} name="severity" defaultValue={sev} className="rounded-md border border-line bg-panel px-2 py-1">
          <option value="">심각도 선택</option>
          {[4, 3, 2, 1].map((s) => <option key={s} value={s}>{SEVERITY[s]}</option>)}
        </select>
        <button name="intent" value="save" className="rounded-md border border-good/50 px-3 py-1 text-good hover:bg-panel">저장 (같으면 확인, 다르면 수정)</button>
        <button name="intent" value="exclude" className="rounded-md border border-bad/50 px-3 py-1 text-bad hover:bg-panel">제외</button>
        {i.review_status !== "unreviewed" && <button name="intent" value="reset" className="rounded-md border border-line px-3 py-1 text-muted hover:text-ink">되돌리기</button>}
      </form>
    </li>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="num mt-1 text-xl font-semibold">{value}</p>
      {note && <p className="num mt-0.5 text-[11px] text-muted">{note}</p>}
    </div>
  );
}
