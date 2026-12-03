import { useImperativeHandle } from 'react'
import type { ComponentProps, CSSProperties } from 'react'
import { useGlass } from '../glass'

export interface LiquidGlassSurfaceProps extends ComponentProps<'div'> {
  cornerRadius?: number
  /** Retained for compatibility. 32 is Glisse's default bend; 0 turns refraction off. */
  displacementScale?: number
}

/** Standalone entry for the same material used by effects.glass. */
export function LiquidGlassSurface({
  className,
  style,
  ref,
  cornerRadius = 16,
  displacementScale = 32,
  ...props
}: LiquidGlassSurfaceProps) {
  const { host, props: glass } = useGlass<HTMLDivElement>(true)
  useImperativeHandle(ref, () => host.current!, [host])
  const bend = Number.isFinite(displacementScale) ? Math.max(0, displacementScale) : 32
  return (
    <div
      data-glisse-refraction={bend === 0 ? 'off' : undefined}
      {...props}
      {...glass}
      className={['zx-liquid-glass', className].filter(Boolean).join(' ')}
      style={
        { borderRadius: cornerRadius, '--lg-glass-bend': bend / 16, ...style } as CSSProperties
      }
    />
  )
}
