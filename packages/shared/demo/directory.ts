/** Reveal the current row without scrolling the preview or moving focus. */
function revealDirectoryItem(list: HTMLElement) {
  const current = list.querySelector('[aria-current="page"]')
  if (!current || !list.clientHeight) return
  const bounds = list.getBoundingClientRect()
  const item = current.getBoundingClientRect()
  if (item.top < bounds.top || item.bottom > bounds.bottom) {
    list.scrollTop += item.top - bounds.top - (bounds.height - item.height) / 2
  }
}

/** The list can be hidden at navigation time and reappear after a resize. */
export function followDirectory(list: HTMLElement, query: string) {
  if (query.trim()) {
    list.scrollTop = 0
    return
  }
  const observer = new ResizeObserver(() => revealDirectoryItem(list))
  observer.observe(list)
  return () => observer.disconnect()
}

/** Enter is unambiguous for an exact name or a single filtered result. */
export function directoryMatch(query: string, results: readonly { name: string }[]) {
  const term = query.trim().toLowerCase()
  if (!term) return
  return results.length === 1
    ? results[0].name
    : results.find((item) => item.name.toLowerCase() === term)?.name
}
