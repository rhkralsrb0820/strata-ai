import type { ReactNode } from "react";
import { EVIDENCE } from "@/lib/nav";

export function PageHeader({ no, title, en, children }: { no: string; title: string; en: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="num text-xs text-muted">{no} · {en}</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">{title}</h1>
      </div>
      {children}
    </div>
  );
}

/** Panel with the chart-metadata footer required by PRD §15 (source, period, sample, method, limits). */
export function Panel({ title, meta, children, className = "" }: {
  title: string;
  meta?: { unit?: string; period?: string; source?: string; sample?: string; method?: string; limits?: string };
  children: ReactNode;
  className?: string;
}) {
  const items = meta && ([
    ["단위", meta.unit], ["기간", meta.period], ["출처", meta.source], ["표본", meta.sample], ["방법", meta.method], ["한계", meta.limits],
  ].filter(([, v]) => v) as [string, string][]);
  return (
    <section className={`min-w-0 rounded-lg border border-line bg-panel ${className}`}>
      <h2 className="border-b border-line px-4 py-2.5 text-sm font-medium">{title}</h2>
      <div className="p-4">{children}</div>
      {items && items.length > 0 && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-[11px] text-muted">
          {items.map(([k, v]) => (
            <div key={k} className="flex gap-1"><dt className="font-medium">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}

const CLASS_TONE: Record<string, string> = {
  A: "border-good/40 text-good", B: "border-good/40 text-good", C: "border-accent/40 text-accent",
  D: "border-accent/40 text-accent", E: "border-warn/40 text-warn", F: "border-warn/40 text-warn",
  G: "border-bad/40 text-bad", H: "border-bad/40 text-bad",
};

export function EvidenceBadge({ cls }: { cls: string }) {
  return (
    <span title={EVIDENCE[cls]} className={`num inline-flex items-center rounded border px-1.5 text-[11px] leading-5 ${CLASS_TONE[cls] ?? "border-line"}`}>
      {cls}<span className="ml-1 font-sans">{EVIDENCE[cls]}</span>
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-panel px-6 py-10 text-center">
      <p className="text-sm font-medium">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-lg bg-sunken" />
      ))}
    </div>
  );
}

export const fmt = (n: number) => n.toLocaleString("ko-KR");
