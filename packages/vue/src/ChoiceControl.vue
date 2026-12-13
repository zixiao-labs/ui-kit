<script setup lang="ts">
import { computed, inject, nextTick } from 'vue'
import type { AriaAttributes } from 'vue'
import { checkboxGroup } from './checkbox-group'
import Icon from './Icon.vue'
import { useModelValue } from './model'

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    kind: 'checkbox' | 'switch'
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
const group = props.kind === 'checkbox' ? inject(checkboxGroup, undefined) : undefined
const own = useModelValue(
  () => props.modelValue,
  props.defaultChecked,
  (next) => emit('update:modelValue', next),
)
const checked = computed(() =>
  group && props.value !== undefined ? group.selected(props.value) : own.value,
)
const disabled = computed(() => props.disabled || group?.disabled() || false)
async function change(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  if (group && props.value !== undefined) group.change(props.value, input.checked)
  else own.value = input.checked
  await nextTick()
  input.checked = checked.value
  input.indeterminate = props.indeterminate
}
</script>

<template>
  <label
    class="zx-choice"
    :class="kind === 'checkbox' ? 'zx-checkbox' : 'zx-switch'"
    :data-disabled="disabled ? '' : undefined"
    :data-selected="checked ? '' : undefined"
    :data-indeterminate="indeterminate ? '' : undefined"
    :data-invalid="group?.invalid() ? '' : undefined"
  >
    <input
      v-bind="$attrs"
      class="zx-sr-only"
      type="checkbox"
      :role="kind === 'switch' ? 'switch' : undefined"
      :name="name ?? group?.name()"
      :value="value"
      :checked="checked"
      :indeterminate.prop="indeterminate"
      :disabled="disabled"
      :required="required"
      :aria-invalid="
        group?.invalid() ? true : ($attrs['aria-invalid'] as AriaAttributes['aria-invalid'])
      "
      @change="change"
    />
    <span v-if="kind === 'checkbox'" class="zx-checkbox__box" aria-hidden="true">
      <Icon :name="indeterminate ? 'minus' : 'check'" />
    </span>
    <span v-else class="zx-switch__track" aria-hidden="true"
      ><span class="zx-switch__thumb"
    /></span>
    <span class="zx-choice__label"><slot /></span>
  </label>
</template>
