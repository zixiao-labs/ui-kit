<script setup lang="ts">
import { nextTick, useId } from 'vue'
import type { ButtonSize } from './contracts.js'
import { useModelValue } from './model'

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    label?: string
    description?: string
    errorMessage?: string
    modelValue?: string
    defaultValue?: string
    id?: string
    size?: ButtonSize
    variant?: 'outline' | 'tonal'
    type?: string
    multiline?: boolean
    invalid?: boolean
  }>(),
  { size: 'md', variant: 'outline', type: 'text' },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
const value = useModelValue(
  () => props.modelValue,
  props.defaultValue ?? '',
  (next) => emit('update:modelValue', next),
)
type TextControl = HTMLInputElement | HTMLTextAreaElement
let composing: TextControl | undefined
// Read the live DOM value during composition so a VDOM update cannot write the
// last committed value over the text that the IME is still editing.
const inputValue = () => {
  const committed = value.value
  return composing?.value ?? committed
}
function startComposition(event: CompositionEvent) {
  composing = event.currentTarget as TextControl
}
function finishComposition(event: CompositionEvent) {
  composing = undefined
  void update(event)
}
async function update(event: Event) {
  const input = event.currentTarget as TextControl
  if (composing === input || (event as InputEvent).isComposing) return
  value.value = input.value
  await nextTick()
  if (composing !== input && input.value !== value.value) input.value = value.value
}
</script>

<template>
  <div class="zx-field" :data-invalid="invalid ? '' : undefined">
    <label v-if="label" class="zx-label" :for="$props.id ?? id">{{ label }}</label>
    <textarea
      v-if="multiline"
      v-bind="$attrs"
      :id="$props.id ?? id"
      class="zx-input zx-textarea"
      :data-variant="variant"
      :data-size="size"
      :value="inputValue()"
      :aria-invalid="invalid || undefined"
      :aria-describedby="
        [
          description && `${id}-description`,
          invalid && errorMessage && `${id}-error`,
          $attrs['aria-describedby'],
        ]
          .filter(Boolean)
          .join(' ') || undefined
      "
      @input="update"
      @compositionstart="startComposition"
      @compositionend="finishComposition"
    />
    <input
      v-else
      v-bind="$attrs"
      :id="$props.id ?? id"
      class="zx-input"
      :type="type"
      :data-variant="variant"
      :data-size="size"
      :value="inputValue()"
      :aria-invalid="invalid || undefined"
      :aria-describedby="
        [
          description && `${id}-description`,
          invalid && errorMessage && `${id}-error`,
          $attrs['aria-describedby'],
        ]
          .filter(Boolean)
          .join(' ') || undefined
      "
      @input="update"
      @compositionstart="startComposition"
      @compositionend="finishComposition"
    />
    <p v-if="description" :id="`${id}-description`" class="zx-description">{{ description }}</p>
    <p v-if="invalid && errorMessage" :id="`${id}-error`" class="zx-error-message">
      {{ errorMessage }}
    </p>
  </div>
</template>
