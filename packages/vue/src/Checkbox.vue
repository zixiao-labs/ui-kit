<script setup lang="ts">
import ChoiceControl from './ChoiceControl.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    defaultChecked?: boolean
    disabled?: boolean
    indeterminate?: boolean
    name?: string
    value?: string
    required?: boolean
  }>(),
  { modelValue: undefined },
)
const emit = defineEmits<{ 'update:modelValue': [checked: boolean] }>()
</script>

<template>
  <ChoiceControl
    v-bind="props"
    kind="checkbox"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <slot />
  </ChoiceControl>
</template>
