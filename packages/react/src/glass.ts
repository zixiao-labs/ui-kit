import { useCallback, useRef } from 'react'

/** Glass is decorative and does not change the component's semantic variant. */
export interface GlassEffects {
  glass?: boolean
}

function attachGlass(node: HTMLElement) {
  const { defaultView: view } = node.ownerDocument
  if (
    !view?.ResizeObserver ||
    !view.MutationObserver ||
    !(
      view.CSS?.supports('backdrop-filter', 'blur(1px)') ||
      view.CSS?.supports('-webkit-backdrop-filter', 'blur(1px)')
    )
  )
    return

  const opaque = view.matchMedia(
    '(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)',
  )
  let cancel: (() => void) | undefined
  const sync = () => {
    cancel?.()
    cancel = undefined
    if (opaque.matches) return

    let disposed = false
    let stop: (() => void) | undefined
    void import('./glass-optics')
      .then(({ startGlass }) => {
        if (!disposed && node.isConnected) stop = startGlass(node)
      })
      .catch(() => {
        // Keep the opaque CSS fallback if the optional optics cannot load.
      })
    cancel = () => {
      disposed = true
      stop?.()
    }
  }
  opaque.addEventListener('change', sync)
  sync()
  return () => {
    opaque.removeEventListener('change', sync)
    cancel?.()
  }
}

/** A callback ref also handles React Aria surfaces that mount only while open. */
export function useGlass<T extends HTMLElement>(glass: boolean | undefined) {
  const host = useRef<T | null>(null)
  const stop = useRef<(() => void) | undefined>(undefined)
  const ref = useCallback(
    (node: T | null) => {
      stop.current?.()
      host.current = node
      stop.current = node && glass ? attachGlass(node) : undefined
    },
    [glass],
  )
  return { host, props: { ref, 'data-zx-glass': glass || undefined } }
}
