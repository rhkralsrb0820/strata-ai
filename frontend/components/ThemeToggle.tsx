"use client";

export default function ThemeToggle() {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-md border border-line bg-panel px-2.5 py-1 text-xs text-muted hover:text-ink"
      aria-label="라이트/다크 모드 전환"
    >
      <span className="dark:hidden">다크</span>
      <span className="hidden dark:inline">라이트</span>
    </button>
  );
}
