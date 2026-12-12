<script setup lang="ts">
import type { SurfaceVariant } from './contracts.js'
withDefaults(defineProps<{ variant?: SurfaceVariant }>(), { variant: 'flat' })
</script>

<template>
  <div class="zx-surface" :data-variant="variant"><slot /></div>
</template>
