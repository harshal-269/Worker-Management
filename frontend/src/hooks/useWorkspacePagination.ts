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

