"use client";

export default function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="rounded-lg border border-bad/40 bg-panel p-6">
      <p className="text-sm font-medium text-bad">데이터를 불러오지 못했습니다</p>
      <p className="mt-2 text-sm text-muted">
        DB 파일이 없으면 저장소 루트에서 <code className="num">python automation/python/db.py init</code> 후 수집기를 실행하세요.
      </p>
      <pre className="num mt-3 overflow-x-auto rounded bg-sunken p-2 text-xs text-muted">{msg}</pre>
      <button type="button" onClick={retry} className="mt-3 rounded-md border border-line px-3 py-1 text-sm hover:bg-sunken">
        다시 시도
      </button>
    </div>
  );
}
