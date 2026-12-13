<script setup lang="ts">
import { useId } from 'vue'
import Icon from './Icon.vue'
import { useModelValue } from './model'

const props = withDefaults(
  defineProps<{
    title: string
    modelValue?: boolean
    defaultOpen?: boolean
    disabled?: boolean
  }>(),
  { modelValue: undefined },
)
const emit = defineEmits<{ 'update:modelValue': [open: boolean] }>()
const id = useId()
const open = useModelValue(
  () => props.modelValue,
  props.defaultOpen,
  (next) => emit('update:modelValue', next),
)
</script>

<template>
  <div class="zx-disclosure" :data-expanded="open ? '' : undefined">
    <h3 class="zx-disclosure__heading">
      <button
        type="button"
        class="zx-disclosure__trigger"
        :disabled="disabled"
        :aria-expanded="open"
        :aria-controls="id"
        @click="open = !open"
      >
        <span>{{ title }}</span>
        <Icon name="down" class="zx-disclosure__chevron" />
      </button>
    </h3>
    <div :id="id" class="zx-disclosure__panel" :hidden="!open">
      <div class="zx-disclosure__body"><slot /></div>
    </div>
  </div>
</template>
