import { useEffect, useImperativeHandle } from 'react'
import type { Ref } from 'react'
import { useGlass } from './glass'
import type { GlassEffects } from './glass'

/** Decorative effects are independent of the component's semantic variant. */
export interface SurfaceEffects extends GlassEffects {
  shadow?: 'gpu'
  tilt?: boolean
  backlight?: boolean
}

/** Small action targets stay still; tilt belongs on larger content surfaces. */
export type ButtonEffects = Omit<SurfaceEffects, 'tilt'>

function attachTilt(node: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  let frame = 0
  let clientX = 0
  let clientY = 0
  function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    node.style.removeProperty('--zx-effect-rotate-x')
    node.style.removeProperty('--zx-effect-rotate-y')
    node.style.removeProperty('--zx-effect-pointer-x')
    node.style.removeProperty('--zx-effect-pointer-y')
    node.removeAttribute('data-zx-tilting')
  }
  function move(event: PointerEvent) {
    // Nested opted-in surfaces own their own movement. Never capture touch/scroll.
    if (
      reduced.matches ||
      !fine.matches ||
      event.pointerType !== 'mouse' ||
      (event.target instanceof Element && event.target.closest('[data-zx-tilt]') !== node)
    ) {
      reset()
      return
    }
    clientX = event.clientX
    clientY = event.clientY
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      const bounds = node.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, ((clientX - bounds.left) / bounds.width) * 2 - 1))
      const y = Math.max(-1, Math.min(1, ((clientY - bounds.top) / bounds.height) * 2 - 1))
      node.style.setProperty('--zx-effect-rotate-x', `${-y * 5}deg`)
      node.style.setProperty('--zx-effect-rotate-y', `${x * 5}deg`)
      node.style.setProperty('--zx-effect-pointer-x', `${50 + x * 35}%`)
      node.style.setProperty('--zx-effect-pointer-y', `${50 + y * 35}%`)
      node.setAttribute('data-zx-tilting', '')
    })
  }
  node.addEventListener('pointermove', move, { passive: true })
  node.addEventListener('pointerleave', reset)
  node.addEventListener('pointercancel', reset)
  node.addEventListener('focusin', reset)
  window.addEventListener('blur', reset)
  reduced.addEventListener('change', reset)
  fine.addEventListener('change', reset)
  return () => {
    reset()
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerleave', reset)
    node.removeEventListener('pointercancel', reset)
    node.removeEventListener('focusin', reset)
    window.removeEventListener('blur', reset)
    reduced.removeEventListener('change', reset)
    fine.removeEventListener('change', reset)
  }
}

function attachShadow(node: HTMLElement, canvas: HTMLCanvasElement) {
  let disposed = false
  let stop: (() => void) | undefined
  // No GPU code, parser, adapter request or render loop on the default path.
  void import('./gpu-shadow')
    .then(({ startGpuShadow }) => {
      if (!disposed) stop = startGpuShadow(node, canvas)
    })
    .catch(() => {
      // The CSS shadow remains usable if the optional chunk cannot be loaded.
    })
  return () => {
    disposed = true
    stop?.()
  }
}

export function useSurfaceEffects<T extends HTMLElement>(
  effects: SurfaceEffects | undefined,
  forwardedRef: Ref<T> | undefined,
  disabled = false,
) {
  const shadow = effects?.shadow === 'gpu'
  const tilt = effects?.tilt === true
  const backlight = effects?.backlight === true
  const glass = effects?.glass === true
  const enabled = shadow || tilt || backlight || glass
  const { host, props: glassProps } = useGlass<T>(glass)
  useImperativeHandle(forwardedRef, () => host.current!, [host])

  useEffect(() => {
    const node = host.current
    if (!node || !tilt || disabled) return
    return attachTilt(node)
  }, [host, tilt, disabled])

  useEffect(() => {
    const node = host.current
    const canvas = node?.querySelector<HTMLCanvasElement>(':scope > .zx-effect-shadow')
    if (!node || !canvas || !shadow || disabled || !navigator.gpu) return
    return attachShadow(node, canvas)
  }, [host, shadow, disabled])

  return {
    ...glassProps,
    'data-zx-effects': enabled || undefined,
    'data-zx-shadow': shadow || undefined,
    'data-zx-tilt': tilt || undefined,
    'data-zx-backlight': backlight || undefined,
  }
}

export function EffectLayers({ effects }: { effects?: SurfaceEffects }) {
  return (
    <>
      {effects?.shadow === 'gpu' && <canvas className="zx-effect-shadow" aria-hidden="true" />}
      {effects?.backlight && <span className="zx-effect-backlight" aria-hidden="true" />}
      {effects?.tilt && <span className="zx-effect-sheen" aria-hidden="true" />}
    </>
  )
}
