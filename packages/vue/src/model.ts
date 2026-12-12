import { computed, shallowRef } from 'vue'

/** Undefined leaves state local; a defined value remains owned by the caller. */
export function useModelValue<T>(
  value: () => T | undefined,
  initial: T,
  update: (next: T) => void,
) {
  const local = shallowRef(initial)
  return computed<T>({
    get: () => {
      const current = value()
      return current === undefined ? local.value : current
    },
    set(next) {
      const current = value()
      if (Object.is(next, current === undefined ? local.value : current)) return
      if (current === undefined) local.value = next
      update(next)
    },
  })
}
