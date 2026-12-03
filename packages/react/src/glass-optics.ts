import { attachRefraction } from './vendor/glisse/src/internal/refraction'

function opticalStyle(node: HTMLElement) {
  const style = getComputedStyle(node)
  // Never observe Glisse's own output (--lg-rim/--lg-filter) as an input.
  return [
    style.borderTopLeftRadius,
    style.getPropertyValue('corner-top-left-shape'),
    style.colorScheme,
    ...[
      '--lg-edge',
      '--lg-rim-shine',
      '--lg-glass-bend',
      '--lg-glass-dispersion',
      '--lg-glass-depth',
      '--lg-blur',
      '--lg-saturate',
    ].map((property) => style.getPropertyValue(property)),
    node.parentElement?.closest('[data-zx-glass]'),
  ]
}

export function startGlass(node: HTMLElement) {
  node.setAttribute('data-zx-glass-renderer', 'glisse')
  let fitting: ReturnType<typeof attachRefraction>
  try {
    fitting = attachRefraction(node)
  } catch (error) {
    node.removeAttribute('data-zx-glass-renderer')
    throw error
  }

  let previous = opticalStyle(node)
  let frame = 0
  const update = () => {
    frame = 0
    const next = opticalStyle(node)
    if (next.every((value, i) => value === previous[i])) return
    previous = next
    fitting.refit()
  }
  const watch = new MutationObserver(() => {
    if (!frame) frame = requestAnimationFrame(update)
  })
  // Local theme providers and React Aria's portal snapshot both use these
  // attributes. Don't rescan unrelated branches when a theme changes.
  for (let scope: HTMLElement | null = node; scope; scope = scope.parentElement) {
    watch.observe(scope, {
      attributes: true,
      attributeFilter: [
        'class',
        'style',
        'data-zx-style',
        'data-zx-color-mode',
        'data-zx-theme',
        'data-zx-glass',
      ],
    })
  }
  return () => {
    watch.disconnect()
    cancelAnimationFrame(frame)
    fitting.stop()
    node.removeAttribute('data-zx-glass-renderer')
  }
}
