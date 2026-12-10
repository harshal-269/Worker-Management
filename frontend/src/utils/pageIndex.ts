export function pageIndex(page: number, total: number, size: number) {
  return Math.max(0, Math.min(page, Math.ceil(total / size) - 1));
}
