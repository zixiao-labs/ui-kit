<script setup lang="ts">
import { provide, useId } from 'vue'
import { checkboxGroup } from './checkbox-group'
import { useModelValue } from './model'

const props = withDefaults(
  defineProps<{
    label: string
    description?: string
    errorMessage?: string
    name?: string
    disabled?: boolean
    invalid?: boolean
    orientation?: 'horizontal' | 'vertical'
    modelValue?: readonly string[]
    defaultValue?: readonly string[]
  }>(),
  { orientation: 'vertical' },
)
const emit = defineEmits<{ 'update:modelValue': [value: readonly string[]] }>()
const id = useId()
const values = useModelValue(
  () => props.modelValue,
  props.defaultValue ?? [],
  (next) => emit('update:modelValue', next),
)
provide(checkboxGroup, {
  selected: (value) => values.value.includes(value),
  change(value, checked) {
    if (checked === values.value.includes(value)) return
    values.value = checked
      ? [...values.value, value]
      : values.value.filter((item) => item !== value)
  },
  name: () => props.name,
  disabled: () => props.disabled,
  invalid: () => props.invalid,
})
</script>

<template>
  <fieldset
    class="zx-field zx-choice-group"
    :data-orientation="orientation"
    :disabled="disabled"
    :aria-invalid="invalid || undefined"
    :aria-describedby="
      [description && `${id}-description`, invalid && errorMessage && `${id}-error`]
        .filter(Boolean)
        .join(' ') || undefined
    "
  >
    <legend class="zx-label">{{ label }}</legend>
    <div class="zx-choice-group__options"><slot /></div>
    <p v-if="description" :id="`${id}-description`" class="zx-description">{{ description }}</p>
    <p v-if="invalid && errorMessage" :id="`${id}-error`" class="zx-error-message">
      {{ errorMessage }}
    </p>
  </fieldset>
</template>
