<script setup lang="ts">
import type { Tone } from './contracts.js'
withDefaults(defineProps<{ title?: string; tone?: Tone }>(), { tone: 'neutral' })
</script>

<template>
  <div class="zx-alert" :role="tone === 'error' ? 'alert' : 'status'" :data-tone="tone">
    <strong v-if="title">{{ title }}</strong>
    <div v-if="$slots.default"><slot /></div>
  </div>
</template>
