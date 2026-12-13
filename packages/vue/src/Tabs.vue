<script setup lang="ts">
import { computed, useId } from 'vue'
import type { TabItem } from './contracts.js'
import { useModelValue } from './model'

const props = withDefaults(
  defineProps<{
    items: readonly TabItem[]
    label: string
    modelValue?: string
    defaultValue?: string
    variant?: 'underline' | 'tonal'
    orientation?: 'horizontal' | 'vertical'
    activation?: 'automatic' | 'manual'
  }>(),
  { variant: 'underline', orientation: 'horizontal', activation: 'automatic' },
)
const emit = defineEmits<{ 'update:modelValue': [id: string] }>()
const id = useId()
const value = useModelValue(
  () => props.modelValue,
  props.defaultValue,
  (next) => {
    if (next !== undefined) emit('update:modelValue', next)
  },
)
const enabled = computed(() => props.items.filter((item) => !item.disabled))
const active = computed(
  () => enabled.value.find((item) => item.id === value.value)?.id ?? enabled.value[0]?.id,
)
const tabId = (key: string) => `${id}-tab-${encodeURIComponent(key)}`
const panelId = (key: string) => `${id}-panel-${encodeURIComponent(key)}`
function onKey(event: KeyboardEvent, key: string) {
  const index = enabled.value.findIndex((item) => item.id === key)
  const current = event.currentTarget as HTMLElement
  const rtl = getComputedStyle(current).direction === 'rtl'
  const horizontal = props.orientation === 'horizontal'
  const previous = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
  const following = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
  const count = enabled.value.length
  let next: TabItem | undefined
  if (event.key === previous) next = enabled.value[(index + count - 1) % count]
  else if (event.key === following) next = enabled.value[(index + 1) % count]
  else if (event.key === 'Home') next = enabled.value[0]
  else if (event.key === 'End') next = enabled.value[count - 1]
  if (!next) return
  event.preventDefault()
  current.ownerDocument.getElementById(tabId(next.id))?.focus()
  if (props.activation === 'automatic') value.value = next.id
}
</script>

<template>
  <div class="zx-tabs" :data-variant="variant" :data-orientation="orientation">
    <div role="tablist" class="zx-tabs__list" :aria-label="label" :aria-orientation="orientation">
      <button
        v-for="item in items"
        :id="tabId(item.id)"
        :key="item.id"
        type="button"
        role="tab"
        class="zx-tabs__tab"
        :data-selected="active === item.id ? '' : undefined"
        :aria-selected="active === item.id"
        :aria-controls="panelId(item.id)"
        :tabindex="active === item.id ? 0 : -1"
        :disabled="item.disabled"
        @click="value = item.id"
        @keydown="onKey($event, item.id)"
      >
        <span v-if="active === item.id" class="zx-tabs__indicator" aria-hidden="true" />
        <span class="zx-navigation-label">{{ item.label }}</span>
      </button>
    </div>
    <div
      v-for="item in items"
      :id="panelId(item.id)"
      :key="item.id"
      class="zx-tabs__panel"
      role="tabpanel"
      :aria-labelledby="tabId(item.id)"
      :hidden="active !== item.id"
      tabindex="0"
    >
      <slot v-if="active === item.id" :name="item.id" />
    </div>
  </div>
</template>
