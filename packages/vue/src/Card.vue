<script setup lang="ts">
import type { SurfaceVariant } from './contracts.js'
withDefaults(defineProps<{ variant?: SurfaceVariant | 'command-palette' }>(), {
  variant: 'outline',
})
</script>

<template>
  <div class="zx-surface zx-card" :data-variant="variant"><slot /></div>
</template>
