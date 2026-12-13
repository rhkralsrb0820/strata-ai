import { readFile } from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import { query } from "@/lib/db";
import { EVIDENCE } from "@/lib/nav";
import { EvidenceBadge, Panel, PageHeader, Skeleton, fmt } from "@/components/ui";
import { setValidation } from "./actions";

type SP = Record<string, string | string[] | undefined>;
const ROOT = path.join(process.cwd(), "..");
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default function DataSources({ searchParams }: PageProps<"/data-sources">) {
  return (
    <>
      <PageHeader no="11" title="데이터 소스" en="Data Sources" />
      <Suspense fallback={<Skeleton rows={5} />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const GROUP = `CASE
  WHEN category LIKE 'financial.%' THEN '재무 공시'
  WHEN category LIKE 'pricing.plan.%' THEN '요금제 가격'
  WHEN category LIKE 'pricing.api.%' THEN 'API 토큰 단가'
  WHEN category LIKE 'funding.%' OR category LIKE 'structure.%' THEN '투자·지배구조'
  WHEN category = 'release' THEN '제품 릴리스'
  WHEN category = 'trend.paper' THEN '연구 논문 (arXiv)'
  WHEN category = 'trend.hf_model' THEN '공개 모델 (Hugging Face)'
  WHEN category LIKE 'profile.%' OR category LIKE 'investment.%' THEN '우리 회사 가정'
  ELSE category END`;

async function scope(sp: SP): Promise<string[] | null> {
  const product = one(sp.product), company = one(sp.company);
  if (product) return [product];
  if (!company) return null;
  const rows = await query<{ id: string }>(
    "SELECT ? AS id UNION SELECT from_id FROM relation WHERE type = 'developed_by' AND to_id = ?", company, company);
  return rows.map((r) => r.id);
}

async function Content({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ids = await scope(sp);
  const from = one(sp.from), to = one(sp.to);
  // Filters: entity scope + date on published (fallback collected) date. Unattributed rows (trends) drop out when scoped.
  const where: string[] = [], args: string[] = [];
  if (ids) { where.push(`entity_id IN (${ids.map(() => "?").join(",")})`); args.push(...ids); }
  if (from) { where.push("substr(COALESCE(published_at, collected_at),1,10) >= ?"); args.push(from); }
  if (to) { where.push("substr(COALESCE(published_at, collected_at),1,10) <= ?"); args.push(to); }
  const W = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const fbWhere = W.replace(/COALESCE\(published_at, collected_at\)/g, "created_at");

  const [groups, classes, fb, queue, status, last] = await Promise.all([
    query<{ grp: string; cls: string; n: number; verified: number; rejected: number; first: string | null; latest: string | null }>(
      `SELECT ${GROUP} AS grp, evidence_class AS cls, count(*) AS n,
              sum(validation_status = 'verified') AS verified, sum(validation_status = 'rejected') AS rejected,
              min(substr(published_at,1,10)) AS first, max(substr(published_at,1,10)) AS latest
       FROM record ${W} GROUP BY grp, cls ORDER BY n DESC`, ...args),
    query<{ cls: string; n: number }>(`SELECT evidence_class AS cls, count(*) AS n FROM record ${W} GROUP BY cls`, ...args),
    query<{ entity_id: string; name: string; month: string; n: number; dup: number }>(
      `SELECT f.entity_id, e.name, substr(f.created_at,1,7) AS month, count(*) AS n, sum(f.dup_group IS NOT NULL) AS dup
       FROM feedback f JOIN entity e ON e.id = f.entity_id ${fbWhere} GROUP BY 1,2,3 ORDER BY 2,3`, ...args),
    query<{ id: number; entity: string; category: string; original_value: string; source_url: string; methodology: string }>(
      `SELECT r.id, e.name AS entity, r.category, r.original_value, r.source_url, r.methodology
       FROM record r JOIN entity e ON e.id = r.entity_id
       ${W ? W.replace(/entity_id/g, "r.entity_id") + " AND" : "WHERE"} r.methodology LIKE 'Transcribed%' AND r.validation_status = 'unverified'
       ORDER BY e.name, r.category`, ...args),
    query<{ status: string; n: number }>(
      "SELECT validation_status AS status, count(*) AS n FROM record WHERE methodology LIKE 'Transcribed%' GROUP BY 1"),
    query<{ rec: string | null; fb: string | null }>(
      "SELECT (SELECT max(collected_at) FROM record WHERE layer = 'raw' AND evidence_class != 'G') AS rec, (SELECT max(collected_at) FROM feedback) AS fb"),
  ]);

  const verification = await readJson<{ run_at: string; checked: Record<string, number>; failures: unknown[] }>("data/sources/verification.json");
  const manifest = await readJson<{ cells: { product: string; month: string; population: number; sampled: number }[]; seed: number }>(
    "data/raw/github/issues-manifest.json");
  const total = classes.reduce((s, c) => s + c.n, 0);
  const maxClass = Math.max(1, ...classes.map((c) => c.n));
  const checked = verification ? Object.values(verification.checked).reduce((a, b) => a + b, 0) : 0;
  const pending = status.find((s) => s.status === "unverified")?.n ?? 0;

  return (
    <div className="space-y-5">
      {/* Refresh & verification status */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="저장된 레코드" value={fmt(total)} note={ids || from || to ? "필터 적용됨" : "전체"} />
        <Stat label="마지막 수집" value={(last[0]?.rec ?? "—").slice(0, 10)} note={`피드백 ${(last[0]?.fb ?? "—").slice(0, 10)}`} />
        <Stat
          label="출처 재대조 (verify.py)"
          value={verification ? (verification.failures.length ? `실패 ${verification.failures.length}` : "실패 0") : "미실행"}
          tone={verification && !verification.failures.length ? "good" : "bad"}
          note={verification ? `${fmt(checked)}건 · ${verification.run_at.slice(0, 16).replace("T", " ")} UTC` : "실행 기록 없음"}
        />
        <Stat label="PM 확인 대기 (수동 입력)" value={fmt(pending)} tone={pending ? "warn" : "good"}
              note={`확인 ${status.find((s) => s.status === "verified")?.n ?? 0} · 거부 ${status.find((s) => s.status === "rejected")?.n ?? 0}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel title="근거 등급별 레코드 수" className="lg:col-span-2"
          meta={{ unit: "건", source: "strata.db record", method: "evidence_class 집계", limits: "피드백(이슈)은 별도 표 — D등급" }}>
          <ul className="space-y-2">
            {Object.keys(EVIDENCE).map((k) => {
              const n = classes.find((c) => c.cls === k)?.n ?? 0;
              return (
                <li key={k} className="grid grid-cols-[9.5rem_1fr_3rem] items-center gap-2 text-sm">
                  <EvidenceBadge cls={k} />
                  <div className="h-2 rounded-sm bg-sunken">
                    {n > 0 && <div className="h-2 rounded-sm bg-accent" style={{ width: `${(n / maxClass) * 100}%` }} />}
                  </div>
                  <span className="num text-right text-xs">{fmt(n)}</span>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="고객 피드백 표본 (VS Code 공개 이슈)" className="lg:col-span-3"
          meta={{ unit: "건", period: "2026-09-01 ~ 2026-11-30", source: "GitHub Issues (openai/codex, anthropics/claude-code)",
                  sample: `목표 칸당 20 · 시드 ${manifest?.seed ?? "—"}`, method: "제품×월 층화 무작위 추출, 봇 제외",
                  limits: "공개 이슈는 전체 고객을 대표하지 않음 · 두 저장소 라벨 기준 다름" }}>
          {fb.length === 0 ? <p className="text-sm text-muted">필터 조건에 맞는 피드백이 없습니다.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr><th className="pb-2 font-normal">제품</th><th className="pb-2 font-normal">월</th><th className="pb-2 font-normal">표본 / 목표 20</th><th className="pb-2 text-right font-normal">모집단</th><th className="pb-2 text-right font-normal">중복 표시</th></tr>
              </thead>
              <tbody>
                {fb.map((r) => {
                  const pop = manifest?.cells.find((c) => c.product === r.entity_id && c.month === r.month)?.population;
                  return (
                    <tr key={r.entity_id + r.month} className="border-t border-line">
                      <td className="py-1.5">{r.name}</td>
                      <td className="num py-1.5">{r.month}</td>
                      <td className="py-1.5">
                        <div className="flex items-center gap-2">
                          <div className="relative h-2 w-28 rounded-sm bg-sunken" title={`${r.n} / 20`}>
                            <div className="h-2 rounded-sm bg-accent" style={{ width: `${Math.min(1, r.n / 20) * 100}%` }} />
                          </div>
                          <span className="num text-xs">{r.n}</span>
                        </div>
                      </td>
                      <td className="num py-1.5 text-right text-xs text-muted">{pop ? fmt(pop) : "—"}</td>
                      <td className="num py-1.5 text-right text-xs">{r.dup}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )}
        </Panel>
      </div>

      <Panel title="데이터 묶음별 현황" meta={{ source: "strata.db record", method: "category·근거 등급별 집계, 게시일 범위", limits: "게시일 없는 레코드(우리 회사 가정 등)는 범위 '—'" }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="pb-2 font-normal">데이터</th><th className="pb-2 font-normal">근거 등급</th><th className="pb-2 text-right font-normal">건수</th><th className="pb-2 text-right font-normal">PM 확인</th><th className="pb-2 pl-4 font-normal">게시일 범위</th></tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.grp + g.cls} className="border-t border-line">
                  <td className="py-1.5">{g.grp}</td>
                  <td className="py-1.5"><EvidenceBadge cls={g.cls} /></td>
                  <td className="num py-1.5 text-right">{fmt(g.n)}</td>
                  <td className="num py-1.5 text-right text-xs">{g.verified || g.rejected ? `${g.verified}/${g.rejected}` : "—"}</td>
                  <td className="num py-1.5 pl-4 text-xs text-muted">{g.first ? `${g.first} ~ ${g.latest}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={`PM 확인 대기 — 공식 페이지에서 옮겨 적은 값 (${queue.length})`}
        meta={{ source: "data/sources/manual/facts.csv", method: "원문 인용과 링크를 보고 확인/거부 → change_log에 기록", limits: "verify.py가 인용문 일치는 이미 확인함. 여기서는 사람이 의미·맥락을 확인" }}>
        {queue.length === 0 ? <p className="text-sm text-muted">확인을 기다리는 항목이 없습니다.</p> : (
          <ul className="divide-y divide-line">
            {queue.map((q) => (
              <li key={q.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><span className="font-medium">{q.entity}</span> <span className="num text-xs text-muted">{q.category}</span></p>
                  <p className="num mt-0.5 text-sm">{q.original_value}</p>
                  <p className="mt-1 text-xs text-muted">“{q.methodology.split("Quote: ")[1]}”</p>
                  <a href={q.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-xs text-accent hover:underline">{q.source_url}</a>
                </div>
                <div className="flex shrink-0 gap-2">
                  <form action={setValidation}>
                    <input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value="verified" />
                    <button className="rounded-md border border-good/50 px-3 py-1 text-xs text-good hover:bg-sunken">확인</button>
                  </form>
                  <form action={setValidation}>
                    <input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value="rejected" />
                    <button className="rounded-md border border-bad/50 px-3 py-1 text-xs text-bad hover:bg-sunken">거부</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-xs text-muted">
        가상·합성 데이터 없음 (H등급 0건). 우리 회사(STRATA Intelligence) 수치는 전부 사용자 가정(G)입니다. 상세 소스·한계: <code className="num">data/sources/registry.md</code>
      </p>
    </div>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "good" | "warn" | "bad" }) {
  const color = tone === "good" ? "text-good" : tone === "warn" ? "text-warn" : tone === "bad" ? "text-bad" : "";
  return (
    <div className="rounded-lg border border-line bg-panel px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`num mt-1 text-xl font-semibold ${color}`}>{value}</p>
      {note && <p className="num mt-0.5 text-[11px] text-muted">{note}</p>}
    </div>
  );
}

async function readJson<T>(rel: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path.join(ROOT, rel), "utf-8")) as T;
  } catch {
    return null;
  }
}
