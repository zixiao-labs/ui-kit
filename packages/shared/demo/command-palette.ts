const exampleCommands = [
  { label: '转到文件', alias: 'Go to File' },
  { label: '切换终端', alias: 'Toggle Terminal' },
  { label: '格式化文档', alias: 'Format Document' },
  { label: '打开设置', alias: 'Open Settings' },
]

export function matchCommands(query: string) {
  const term = query.trim().toLowerCase()
  return exampleCommands.filter(({ label, alias }) =>
    `${label} ${alias}`.toLowerCase().includes(term),
  )
}

// Keep native focus and activation so Tab, Space, and assistive technology still work.
export function navigateCommands(panel: HTMLDivElement, event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return
  }
  const { key, target } = event
  if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Enter') return

  const input = panel.querySelector<HTMLInputElement>(':scope > .zx-card__command-search > input')
  const buttons = Array.from(
    panel.querySelectorAll<HTMLButtonElement>(':scope > .zx-card__command-list > button:enabled'),
  )
  if (!input || !buttons.length) return

  if (key === 'Enter') {
    if (target === input) {
      event.preventDefault()
      if (!event.repeat) buttons[0].click()
    }
    return
  }
  if (target === input) {
    event.preventDefault()
    buttons[key === 'ArrowDown' ? 0 : buttons.length - 1].focus()
    return
  }

  const index = buttons.findIndex((button) => button === target)
  if (index < 0) return
  event.preventDefault()
  const next = buttons[index + (key === 'ArrowDown' ? 1 : -1)] ?? input
  next.focus()
}
