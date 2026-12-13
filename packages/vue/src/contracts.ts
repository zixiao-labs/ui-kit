export type ButtonVariant = 'solid' | 'tonal' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'
export type SurfaceVariant = 'flat' | 'tonal' | 'outline'
export type Tone = 'neutral' | 'accent' | 'error'

export interface TabItem {
  id: string
  label: string
  disabled?: boolean
}
