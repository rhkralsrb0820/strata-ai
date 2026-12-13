"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Option } from "./Filters";

const field = "h-8 rounded-md border border-line bg-panel px-2 text-xs text-ink";

export default function FilterControls({ companies, products }: { companies: Option[]; products: Option[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(next.size ? `${path}?${next}` : path, { scroll: false });
  }

  const active = ["company", "product", "from", "to"].some((k) => params.get(k));

  return (
    <form className="flex flex-1 flex-wrap items-center gap-2" role="search" aria-label="전역 필터" onSubmit={(e) => e.preventDefault()}>
      <label className="sr-only" htmlFor="f-company">기업</label>
      <select id="f-company" className={field} value={params.get("company") ?? ""} onChange={(e) => set("company", e.target.value)}>
        <option value="">전체 기업</option>
        {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <label className="sr-only" htmlFor="f-product">제품</label>
      <select id="f-product" className={field} value={params.get("product") ?? ""} onChange={(e) => set("product", e.target.value)}>
        <option value="">전체 제품</option>
        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <label className="flex items-center gap-1 text-xs text-muted">
        게시일
        <input type="date" className={`${field} num`} value={params.get("from") ?? ""} onChange={(e) => set("from", e.target.value)} aria-label="시작일" />
        –
        <input type="date" className={`${field} num`} value={params.get("to") ?? ""} onChange={(e) => set("to", e.target.value)} aria-label="종료일" />
      </label>
      {active && (
        <button type="button" className="text-xs text-accent hover:underline" onClick={() => router.replace(path)}>
          필터 초기화
        </button>
      )}
    </form>
  );
}
