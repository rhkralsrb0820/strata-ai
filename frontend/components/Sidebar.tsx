"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { NAV } from "@/lib/nav";

function Links({ onNavigate }: { onNavigate: () => void }) {
  const path = usePathname();
  const qs = useSearchParams().toString(); // keep global filters across pages
  return (
    <ul className="space-y-0.5">
      {NAV.map((n) => {
        const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
        return (
          <li key={n.href}>
            <Link
              href={qs ? `${n.href}?${qs}` : n.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-baseline gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                active ? "bg-sunken font-medium text-ink" : "text-muted hover:bg-sunken hover:text-ink"
              }`}
            >
              <span className="num text-[11px] opacity-60">{n.no}</span>
              <span className="flex-1">{n.ko}</span>
              {n.day === 5 ? null : (
                <span className="num text-[10px] opacity-50">{n.day ? `D${n.day}` : "후속"}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="주 메뉴" className="border-b border-line bg-panel md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-4 py-3 md:py-4">
        <Link href="/" className="text-[15px] font-semibold tracking-tight">
          STRATA <span className="text-accent">AI</span>
          <span className="ml-2 align-middle text-[10px] font-normal text-muted">파일럿</span>
        </Link>
        <button
          type="button"
          className="rounded-md border border-line px-2 py-1 text-xs md:hidden"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          메뉴
        </button>
      </div>
      <div className={`${open ? "block" : "hidden"} px-2 pb-3 md:block`}>
        <Suspense fallback={null}>
          <Links onNavigate={() => setOpen(false)} />
        </Suspense>
      </div>
    </nav>
  );
}
