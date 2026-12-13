import { createMemo, For, Show, splitProps } from 'solid-js'
import type { JSX } from 'solid-js'
import { Select as KSelect } from '@kobalte/core/select'
import { Combobox as KCombobox, useComboboxContext } from '@kobalte/core/combobox'
import { Listbox as KListbox } from '@kobalte/core/listbox'
import { Icon } from './icons'
import { fieldsetDisabled } from './fieldset-context'
import { portalTheme } from './portal-theme'
import { cx } from './utils'

export interface SelectOption {
  id: string
  label: string
  icon?: JSX.Element
  disabled?: boolean
  description?: string
}
type PickerItems =
  | { items: readonly SelectOption[]; options?: never }
  | { items?: never; /** @deprecated Use items. */ options: readonly SelectOption[] }

export type SelectProps = PickerItems & {
  label: string
  value?: string | null
  defaultValue?: string | null
  onChange?: (id: string | null) => void
  placeholder?: string
  description?: string
  errorMessage?: string
  disabled?: boolean
  required?: boolean
  readOnly?: boolean
  validationState?: 'valid' | 'invalid'
  name?: string
  id?: string
  class?: string
}

function OptionIcon(props: { icon?: JSX.Element }) {
  return (
    <Show when={props.icon}>
      <span class="zx-picker-option-icon" aria-hidden="true">
        {props.icon}
      </span>
    </Show>
  )
}

const fieldKeys = [
  'items',
  'options',
  'value',
  'defaultValue',
  'onChange',
  'label',
  'placeholder',
  'description',
  'errorMessage',
  'class',
] as const

export function Select(props: SelectProps) {
  const disabled = fieldsetDisabled(() => props.disabled)
  const [local, rest] = splitProps(props, fieldKeys)
  const theme = portalTheme()
  const items = createMemo(() => [...(local.items ?? local.options ?? [])])
  const selected = (id: string | null | undefined) =>
    items().find((option) => option.id === id) ?? null
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KSelect<SelectOption>
        {...rest}
        disabled={disabled()}
        class={cx('zx-picker-field zx-solid', local.class)}
        options={items()}
        optionValue="id"
        optionTextValue="label"
        optionDisabled="disabled"
        value={local.value === undefined ? undefined : selected(local.value)}
        defaultValue={selected(local.defaultValue) ?? undefined}
        onChange={(option) => local.onChange?.(option?.id ?? null)}
        placeholder={local.placeholder ?? '请选择'}
        itemComponent={(itemProps) => (
          <KSelect.Item item={itemProps.item} class="zx-picker-option">
            <OptionIcon icon={itemProps.item.rawValue.icon} />
            <KSelect.ItemLabel class="zx-picker-option-label">
              {itemProps.item.rawValue.label}
            </KSelect.ItemLabel>
            <KSelect.ItemIndicator class="zx-picker-option-check">
              <Icon name="check" />
            </KSelect.ItemIndicator>
          </KSelect.Item>
        )}
      >
        <KSelect.Label class="zx-picker-label">{local.label}</KSelect.Label>
        <KSelect.HiddenSelect />
        <KSelect.Trigger class="zx-picker-control zx-select-trigger zx-select__trigger">
          <KSelect.Value<SelectOption> class="zx-select-value">
            {(state) => state.selectedOption()?.label}
          </KSelect.Value>
          <Icon name="chevron" />
        </KSelect.Trigger>
        <Show when={local.description}>
          <KSelect.Description class="zx-picker-help">{local.description}</KSelect.Description>
        </Show>
        <KSelect.ErrorMessage class="zx-picker-error">{local.errorMessage}</KSelect.ErrorMessage>
        <KSelect.Portal mount={theme.mount()}>
          <KSelect.Content
            class="zx-picker-popover zx-options-popover zx-select__content zx-solid"
            {...theme.attributes()}
          >
            <KSelect.Listbox class="zx-picker-options" />
          </KSelect.Content>
        </KSelect.Portal>
      </KSelect>
    </span>
  )
}

export type ComboBoxProps = SelectProps & { emptyMessage?: string }

function ComboBoxEmpty(props: { message?: string }) {
  const context = useComboboxContext()
  return (
    <Show when={[...context.listState().collection()].length === 0}>
      <output class="zx-picker-empty">{props.message ?? '没有匹配的结果'}</output>
    </Show>
  )
}

export function ComboBox(props: ComboBoxProps) {
  const disabled = fieldsetDisabled(() => props.disabled)
  const [local, rest] = splitProps(props, [...fieldKeys, 'emptyMessage'])
  const theme = portalTheme()
  const items = createMemo(() => [...(local.items ?? local.options ?? [])])
  const selected = (id: string | null | undefined) =>
    items().find((option) => option.id === id) ?? null
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KCombobox<SelectOption>
        {...rest}
        disabled={disabled()}
        class={cx('zx-picker-field zx-solid', local.class)}
        options={items()}
        allowsEmptyCollection
        optionValue="id"
        optionTextValue="label"
        optionLabel="label"
        optionDisabled="disabled"
        value={local.value === undefined ? undefined : selected(local.value)}
        defaultValue={selected(local.defaultValue) ?? undefined}
        onChange={(option) => local.onChange?.(option?.id ?? null)}
        itemComponent={(itemProps) => (
          <KCombobox.Item item={itemProps.item} class="zx-picker-option">
            <OptionIcon icon={itemProps.item.rawValue.icon} />
            <KCombobox.ItemLabel class="zx-picker-option-label">
              {itemProps.item.rawValue.label}
            </KCombobox.ItemLabel>
            <KCombobox.ItemIndicator class="zx-picker-option-check">
              <Icon name="check" />
            </KCombobox.ItemIndicator>
          </KCombobox.Item>
        )}
      >
        <KCombobox.Label class="zx-picker-label">{local.label}</KCombobox.Label>
        <KCombobox.HiddenSelect />
        <KCombobox.Control class="zx-picker-control">
          <KCombobox.Input
            class="zx-picker-input"
            placeholder={local.placeholder ?? '搜索并选择'}
          />
          <KCombobox.Trigger class="zx-picker-icon-button" aria-label="显示选项">
            <Icon name="chevron" />
          </KCombobox.Trigger>
        </KCombobox.Control>
        <Show when={local.description}>
          <KCombobox.Description class="zx-picker-help">{local.description}</KCombobox.Description>
        </Show>
        <KCombobox.ErrorMessage class="zx-picker-error">
          {local.errorMessage}
        </KCombobox.ErrorMessage>
        <KCombobox.Portal mount={theme.mount()}>
          <KCombobox.Content
            class="zx-picker-popover zx-options-popover zx-select__content zx-solid"
            {...theme.attributes()}
          >
            <KCombobox.Listbox class="zx-picker-options" />
            <ComboBoxEmpty message={local.emptyMessage} />
          </KCombobox.Content>
        </KCombobox.Portal>
      </KCombobox>
    </span>
  )
}
export interface ListBoxProps {
  options: SelectOption[]
  label: string
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[]) => void
  multiple?: boolean
  class?: string
}
export function ListBox(props: ListBoxProps) {
  return (
    <KListbox<SelectOption>
      class={cx('zx-listbox zx-solid', props.class)}
      aria-label={props.label}
      options={props.options}
      optionValue="id"
      optionTextValue="label"
      optionDisabled="disabled"
      selectionMode={props.multiple ? 'multiple' : 'single'}
      value={props.value}
      defaultValue={props.defaultValue}
      onChange={(keys) => props.onChange?.(Array.from(keys))}
      renderItem={(item) => (
        <KListbox.Item item={item} class="zx-listbox__item">
          <KListbox.ItemLabel>{item.rawValue.label}</KListbox.ItemLabel>
          <KListbox.ItemIndicator class="zx-listbox__check">
            <Icon name="check" />
          </KListbox.ItemIndicator>
        </KListbox.Item>
      )}
    />
  )
}
export interface TagGroupProps {
  label: string
  items: { id: string; label: string }[]
  onRemove?: (id: string) => void
  emptyMessage?: string
}
export function TagGroup(props: TagGroupProps) {
  return (
    <fieldset class="zx-tag-group">
      <legend class="zx-tag-group__label">{props.label}</legend>
      <div class="zx-tag-group__list">
        <For
          each={props.items}
          fallback={<span class="zx-tag-group__empty">{props.emptyMessage ?? '暂无标签'}</span>}
        >
          {(item) => (
            <span class="zx-tag">
              {item.label}
              <Show when={props.onRemove}>
                <button
                  class="zx-tag__remove"
                  type="button"
                  aria-label={`移除 ${item.label}`}
                  onClick={() => props.onRemove?.(item.id)}
                >
                  <Icon name="close" />
                </button>
              </Show>
            </span>
          )}
        </For>
      </div>
    </fieldset>
  )
}
