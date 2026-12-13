<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ButtonSize } from './contracts.js'

const props = withDefaults(defineProps<{ name: string; src?: string; size?: ButtonSize }>(), {
  size: 'md',
})
const failed = ref<string>()
const initials = computed(
  () =>
    props.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0])
      .join('') || '?',
)
</script>

<template>
  <span class="zx-avatar" role="img" :aria-label="name" :data-size="size">
    <img v-if="src && src !== failed" :src="src" alt="" @error="failed = src" />
    <span v-else aria-hidden="true">{{ initials }}</span>
  </span>
</template>
