<script setup lang="ts">
import type { ButtonSize, ButtonVariant } from './contracts.js'

withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
  }>(),
  { variant: 'solid', size: 'md', type: 'button' },
)
</script>

<template>
  <button
    class="zx-button"
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    :data-variant="variant"
    :data-size="size"
  >
    <span v-if="loading" class="zx-button__spinner" aria-hidden="true" />
    <slot />
  </button>
</template>
