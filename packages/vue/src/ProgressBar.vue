<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label?: string
    value?: number
    minValue?: number
    maxValue?: number
    isIndeterminate?: boolean
    valueLabel?: string
    locale?: string
  }>(),
  { minValue: 0, maxValue: 100, value: 0 },
)
const value = computed(() => Math.max(props.minValue, Math.min(props.maxValue, props.value)))
const fraction = computed(() =>
  props.maxValue > props.minValue
    ? (value.value - props.minValue) / (props.maxValue - props.minValue)
    : 0,
)
const display = computed(
  () =>
    props.valueLabel ??
    new Intl.NumberFormat(props.locale, { style: 'percent' }).format(fraction.value),
)
</script>

<template>
  <div
    class="zx-progress"
    role="progressbar"
    :aria-label="label"
    :aria-valuemin="minValue"
    :aria-valuemax="maxValue"
    :aria-valuenow="isIndeterminate ? undefined : value"
    :aria-valuetext="isIndeterminate ? undefined : display"
  >
    <div class="zx-progress-heading">
      <span v-if="label">{{ label }}</span>
      <span v-if="!isIndeterminate">{{ display }}</span>
    </div>
    <div class="zx-progress-track" :data-indeterminate="isIndeterminate ? '' : undefined">
      <div
        class="zx-progress-fill"
        :style="{ transform: `scaleX(${isIndeterminate ? 0.35 : fraction})` }"
      />
    </div>
  </div>
</template>
