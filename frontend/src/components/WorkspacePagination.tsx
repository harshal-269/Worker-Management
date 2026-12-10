import { useState } from "react";

export function useWorkspacePagination<T>(records: T[], filterKey: string) {
  const [size, setSize] = useState(10);
  const [position, setPosition] = useState({ key: filterKey, page: 0 });
  const pages = Math.max(1, Math.ceil(records.length / size));
  const page = Math.min(position.key === filterKey ? position.page : 0, pages - 1);
  return { items: records.slice(page * size, (page + 1) * size), page, pages, size, total: records.length,
    go: (next: number) => setPosition({ key: filterKey, page: Math.max(0, Math.min(next, pages - 1)) }),
    resize: (next: number) => { setSize(next); setPosition({ key: filterKey, page: 0 }); } };
}

type Pagination = Omit<ReturnType<typeof useWorkspacePagination<unknown>>, "items">;
export function WorkspacePagination({ page, pages, size, total, go, resize }: Pagination) {
  return <nav aria-label="Record pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
    <span aria-live="polite">{total ? page * size + 1 : 0}–{Math.min((page + 1) * size, total)} of {total} records</span>
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2">Rows <select className="rounded-lg border border-slate-200 bg-white p-2" value={size} onChange={e => resize(Number(e.target.value))}>{[10,25,50].map(n => <option key={n}>{n}</option>)}</select></label>
      <button type="button" className="lw-secondary" disabled={page === 0} onClick={() => go(page - 1)}>Previous</button>
      <span>{page + 1} / {pages}</span>
      <button type="button" className="lw-secondary" disabled={page + 1 >= pages} onClick={() => go(page + 1)}>Next</button>
    </div>
  </nav>;
}
