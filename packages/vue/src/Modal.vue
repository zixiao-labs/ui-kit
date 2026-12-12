<script setup lang="ts">
import { nextTick, useId, useTemplateRef, watchPostEffect } from 'vue'
import Button from './Button.vue'
import Icon from './Icon.vue'
import { useModelValue } from './model'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    trigger?: string
    modelValue?: boolean
    defaultOpen?: boolean
    closeLabel?: string
    dismissable?: boolean
  }>(),
  { modelValue: undefined, closeLabel: '关闭', dismissable: true },
)
const emit = defineEmits<{ 'update:modelValue': [open: boolean] }>()
const open = useModelValue(
  () => props.modelValue,
  props.defaultOpen,
  (next) => emit('update:modelValue', next),
)
const id = useId()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const requestOpen = () => {
  open.value = true
}
const requestClose = () => {
  open.value = false
}
function syncDialog() {
  const element = dialog.value
  if (element && element.open !== open.value) {
    if (open.value) element.showModal()
    else element.close()
  }
}
watchPostEffect(syncDialog)
async function nativeClose() {
  if (dialog.value?.open !== false) return
  requestClose()
  await nextTick()
  syncDialog()
}
function outside(event: MouseEvent) {
  const element = dialog.value
  if (!props.dismissable || !element || event.target !== element) return
  const rect = element.getBoundingClientRect()
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    requestClose()
}
</script>

<template>
  <div>
    <slot name="trigger" :open="requestOpen">
      <Button v-if="trigger" variant="outline" aria-haspopup="dialog" @click="requestOpen">{{
        trigger
      }}</Button>
    </slot>
    <dialog
      ref="dialog"
      class="zx-modal zx-native-modal"
      :aria-labelledby="`${id}-title`"
      :aria-describedby="description ? `${id}-description` : undefined"
      @click="outside"
      @cancel.prevent="requestClose"
      @close="nativeClose"
    >
      <div class="zx-dialog">
        <header class="zx-dialog__header">
          <h2 :id="`${id}-title`" class="zx-dialog__title">{{ title }}</h2>
          <button
            type="button"
            class="zx-overlay-close"
            :aria-label="closeLabel"
            @click="requestClose"
          >
            <Icon name="close" />
          </button>
        </header>
        <p v-if="description" :id="`${id}-description`" class="zx-dialog__description">
          {{ description }}
        </p>
        <div class="zx-dialog__body"><slot :close="requestClose" /></div>
      </div>
    </dialog>
  </div>
</template>
