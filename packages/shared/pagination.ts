export function paginationWindow(totalPages: number, requested: number) {
  const count = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1
  const current = Number.isFinite(requested)
    ? Math.max(1, Math.min(count, Math.floor(requested)))
    : 1
  const start = Math.max(2, Math.min(current - 1, count - 3))
  const pages = [
    ...new Set([
      1,
      ...Array.from({ length: Math.min(3, Math.max(0, count - 2)) }, (_, i) => start + i),
      count,
    ]),
  ]
  return { count, current, pages }
}
