<script setup lang="ts">
import type { Tone } from './contracts.js'
withDefaults(defineProps<{ tone?: Tone }>(), { tone: 'neutral' })
</script>

<template>
  <span class="zx-badge" :data-tone="tone"><slot /></span>
</template>
