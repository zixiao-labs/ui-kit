import type { InjectionKey } from 'vue'

export const checkboxGroup: InjectionKey<{
  selected: (value: string) => boolean
  change: (value: string, checked: boolean) => void
  disabled: () => boolean
  invalid: () => boolean
  name: () => string | undefined
}> = Symbol('zx-checkbox-group')
