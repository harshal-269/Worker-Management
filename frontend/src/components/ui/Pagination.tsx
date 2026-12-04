type Props = { page: number; total: number; size: number; onChange: (page: number) => void };
export function pageIndex(page: number, total: number, size: number) {
  return Math.max(0, Math.min(page, Math.ceil(total / size) - 1));
}
export default function Pagination({page,total,size,onChange}: Props) {
  const current = pageIndex(page,total,size);
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  return <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-3 text-sm">
    <span className="text-slate-500">{current*size+1}–{Math.min((current+1)*size,total)} of {total}</span>
    <div className="flex items-center gap-2">
      <button type="button" disabled={current===0} onClick={()=>onChange(current-1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Previous</button>
      <span aria-live="polite">{current+1} / {pages}</span>
      <button type="button" disabled={current+1>=pages} onClick={()=>onChange(current+1)} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Next</button>
    </div>
  </nav>;
}
