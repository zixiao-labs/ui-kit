<script setup lang="ts">
import { computed } from 'vue'
import { paginationWindow } from '../../shared/pagination'
import Icon from './Icon.vue'
import { useModelValue } from './model'

const props = withDefaults(
  defineProps<{
    label?: string
    totalPages: number
    modelValue?: number
    defaultPage?: number
    disabled?: boolean
  }>(),
  { label: '分页导航', defaultPage: 1 },
)
const emit = defineEmits<{ 'update:modelValue': [page: number] }>()
const page = useModelValue(
  () => props.modelValue,
  props.defaultPage,
  (next) => emit('update:modelValue', next),
)
const windowed = computed(() => paginationWindow(props.totalPages, page.value))
function change(next: number) {
  if (!props.disabled && next !== windowed.value.current) page.value = next
}
</script>

<template>
  <nav class="zx-pagination" :aria-label="label">
    <button
      class="zx-pagination__button"
      type="button"
      aria-label="上一页"
      :disabled="disabled || windowed.current === 1"
      @click="change(windowed.current - 1)"
    >
      <Icon name="left" />
    </button>
    <span v-for="(number, index) in windowed.pages" :key="number" class="zx-pagination__part">
      <span
        v-if="index > 0 && number - windowed.pages[index - 1] > 1"
        class="zx-pagination__ellipsis"
        aria-hidden="true"
        >…</span
      >
      <button
        class="zx-pagination__button"
        type="button"
        :aria-label="`第 ${number} 页`"
        :aria-current="number === windowed.current ? 'page' : undefined"
        :disabled="disabled"
        @click="change(number)"
      >
        {{ number }}
      </button>
    </span>
    <button
      class="zx-pagination__button"
      type="button"
      aria-label="下一页"
      :disabled="disabled || windowed.current === windowed.count"
      @click="change(windowed.current + 1)"
    >
      <Icon name="right" />
    </button>
  </nav>
</template>
