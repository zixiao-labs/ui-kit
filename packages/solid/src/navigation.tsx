import {
  createContext,
  createComputed,
  createMemo,
  createSignal,
  For,
  Match,
  Show,
  splitProps,
  Switch as MatchSwitch,
  useContext,
} from 'solid-js'
import type { ComponentProps, JSX } from 'solid-js'
import { Dialog as KDialog } from '@kobalte/core/dialog'
import { Popover as KPopover } from '@kobalte/core/popover'
import { Tooltip as KTooltip } from '@kobalte/core/tooltip'
import { Tabs as KTabs } from '@kobalte/core/tabs'
import { Accordion as KAccordion } from '@kobalte/core/accordion'
import { Collapsible as KCollapsible } from '@kobalte/core/collapsible'
import { DropdownMenu as KMenu } from '@kobalte/core/dropdown-menu'
import { Icon } from './icons'
import { FloatingPortalMount, portalTheme } from './portal-theme'
import { controllable, cx } from './utils'
import { paginationWindow } from '../../shared/pagination'

function ItemLabel(props: { label: JSX.Element; icon?: JSX.Element }) {
  return (
    <>
      <Show when={props.icon}>
        <span class="zx-navigation-icon" aria-hidden="true">
          {props.icon}
        </span>
      </Show>
      <span class="zx-navigation-label">{props.label}</span>
    </>
  )
}

export interface TabItem {
  id: string
  label: JSX.Element
  content: JSX.Element
  icon?: JSX.Element
  disabled?: boolean
}
export type TabsProps = Omit<ComponentProps<typeof KTabs<'div'>>, 'children'> & {
  items: readonly TabItem[]
  label: string
  variant?: 'underline' | 'tonal' | 'line'
}
export function Tabs(props: TabsProps) {
  const [local, rest] = splitProps(props, ['items', 'label', 'variant', 'class'])
  return (
    <KTabs
      {...rest}
      class={cx('zx-tabs zx-solid', local.class)}
      data-variant={local.variant === 'tonal' ? 'tonal' : 'underline'}
    >
      <KTabs.List class="zx-tabs__list" aria-label={local.label}>
        <For each={local.items}>
          {(item) => (
            <KTabs.Trigger class="zx-tabs__tab" value={item.id} disabled={item.disabled}>
              <span class="zx-tabs__indicator" aria-hidden="true" />
              <ItemLabel label={item.label} icon={item.icon} />
            </KTabs.Trigger>
          )}
        </For>
      </KTabs.List>
      <For each={local.items}>
        {(item) => (
          <KTabs.Content class="zx-tabs__panel" value={item.id}>
            {item.content}
          </KTabs.Content>
        )}
      </For>
    </KTabs>
  )
}
export interface AccordionItem {
  id: string
  title: JSX.Element
  content: JSX.Element
  disabled?: boolean
}
export type AccordionProps = Omit<ComponentProps<typeof KAccordion<'div'>>, 'children'> & {
  items: readonly AccordionItem[]
}
export function Accordion(props: AccordionProps) {
  const [local, rest] = splitProps(props, ['items', 'class'])
  return (
    <KAccordion collapsible {...rest} class={cx('zx-accordion zx-solid', local.class)}>
      <For each={local.items}>
        {(item) => (
          <KAccordion.Item class="zx-disclosure" value={item.id} disabled={item.disabled}>
            <KAccordion.Header class="zx-disclosure__heading">
              <KAccordion.Trigger class="zx-disclosure__trigger">
                <span>{item.title}</span>
                <Icon name="chevron" class="zx-disclosure__chevron" />
              </KAccordion.Trigger>
            </KAccordion.Header>
            <KAccordion.Content class="zx-disclosure__panel">
              <div class="zx-disclosure__body">{item.content}</div>
            </KAccordion.Content>
          </KAccordion.Item>
        )}
      </For>
    </KAccordion>
  )
}
export const DisclosureGroup = Accordion

export type DisclosureProps = Omit<ComponentProps<typeof KCollapsible<'div'>>, 'title'> & {
  title: JSX.Element
}
export function Disclosure(props: DisclosureProps) {
  const [local, rest] = splitProps(props, ['title', 'class', 'children'])
  return (
    <KCollapsible {...rest} class={cx('zx-disclosure zx-solid', local.class)}>
      <h3 class="zx-disclosure__heading">
        <KCollapsible.Trigger as="button" class="zx-disclosure__trigger">
          <span>{local.title}</span>
          <Icon name="chevron" class="zx-disclosure__chevron" />
        </KCollapsible.Trigger>
      </h3>
      <KCollapsible.Content class="zx-disclosure__panel">
        <div class="zx-disclosure__body">{local.children}</div>
      </KCollapsible.Content>
    </KCollapsible>
  )
}
export function Link(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const [local, rest] = splitProps(props, ['class', 'children'])
  return (
    <a {...rest} class={cx('zx-link', local.class)}>
      {local.children}
    </a>
  )
}
export interface BreadcrumbItem {
  id: string
  label: string
  href?: string
  disabled?: boolean
  icon?: JSX.Element
}
export interface BreadcrumbsProps {
  items: readonly BreadcrumbItem[]
  label?: string
  onAction?: (id: string) => void
  class?: string
}
export function Breadcrumbs(props: BreadcrumbsProps) {
  return (
    <nav aria-label={props.label ?? '面包屑导航'}>
      <ol class={cx('zx-breadcrumbs', props.class)}>
        <For each={props.items}>
          {(item, index) => {
            const last = () => index() === props.items.length - 1
            const actionable = () => !last() && !item.disabled
            const activate = () => props.onAction?.(item.id)
            return (
              <li class="zx-breadcrumbs__item">
                <MatchSwitch
                  fallback={
                    <span
                      aria-current={last() ? 'page' : undefined}
                      aria-disabled={item.disabled || undefined}
                    >
                      <ItemLabel {...item} />
                    </span>
                  }
                >
                  <Match when={actionable() && item.href}>
                    <Link href={item.href} onClick={activate}>
                      <ItemLabel {...item} />
                    </Link>
                  </Match>
                  <Match when={actionable() && props.onAction}>
                    <button type="button" class="zx-link zx-breadcrumb-action" onClick={activate}>
                      <ItemLabel {...item} />
                    </button>
                  </Match>
                </MatchSwitch>
                <Show when={!last()}>
                  <Icon name="right" class="zx-breadcrumbs__separator" />
                </Show>
              </li>
            )
          }}
        </For>
      </ol>
    </nav>
  )
}
type PaginationTotal =
  | { totalPages: number; total?: never }
  | { totalPages?: never; /** @deprecated Use totalPages. */ total: number }

export type PaginationProps = PaginationTotal & {
  page?: number
  defaultPage?: number
  onPageChange?: (page: number) => void
  disabled?: boolean
  label?: string
  class?: string
  /** @deprecated Use onPageChange. */
  onChange?: (page: number) => void
}
export function Pagination(props: PaginationProps) {
  const [value, setValue] = controllable(
    () => props.page,
    props.defaultPage ?? 1,
    () => props.onPageChange ?? props.onChange,
  )
  const windowed = createMemo(() => paginationWindow(props.totalPages ?? props.total, value()))
  const change = (next: number) => {
    if (!props.disabled && next !== windowed().current) setValue(next)
  }
  return (
    <nav class={cx('zx-pagination zx-solid', props.class)} aria-label={props.label ?? '分页导航'}>
      <button
        class="zx-pagination__button"
        type="button"
        aria-label="上一页"
        disabled={props.disabled || windowed().current === 1}
        onClick={() => change(windowed().current - 1)}
      >
        <Icon name="left" />
      </button>
      <For each={windowed().pages}>
        {(n, index) => (
          <span class="zx-pagination__part">
            <Show when={index() > 0 && n - windowed().pages[index() - 1] > 1}>
              <span class="zx-pagination__ellipsis" aria-hidden="true">
                …
              </span>
            </Show>
            <button
              class="zx-pagination__button"
              type="button"
              aria-label={`第 ${n} 页`}
              aria-current={windowed().current === n ? 'page' : undefined}
              disabled={props.disabled}
              onClick={() => change(n)}
            >
              {n}
            </button>
          </span>
        )}
      </For>
      <button
        class="zx-pagination__button"
        type="button"
        aria-label="下一页"
        disabled={props.disabled || windowed().current === windowed().count}
        onClick={() => change(windowed().current + 1)}
      >
        <Icon name="right" />
      </button>
    </nav>
  )
}

export interface OverlayControls {
  close: () => void
}
export interface ModalProps extends Omit<ComponentProps<typeof KDialog>, 'children'> {
  trigger?: JSX.Element
  title: JSX.Element
  description?: string
  class?: string
  surface?: 'modal' | 'drawer' | 'sheet'
  closeLabel?: string
  isDismissable?: boolean
  children?: JSX.Element | ((controls: OverlayControls) => JSX.Element)
}
function DialogSurface(
  props: ModalProps & {
    role?: 'alertdialog'
    blockEscape?: boolean
    onOpenAutoFocus?: (event: Event) => void
  },
) {
  const [local, rest] = splitProps(props, [
    'trigger',
    'title',
    'description',
    'class',
    'surface',
    'children',
    'closeLabel',
    'isDismissable',
    'role',
    'blockEscape',
    'onOpenAutoFocus',
    'open',
    'defaultOpen',
    'onOpenChange',
  ])
  const [open, setOpen] = controllable(
    () => local.open,
    local.defaultOpen ?? false,
    () => local.onOpenChange,
  )
  const close = () => setOpen(false)
  const theme = portalTheme()
  const [content, setContent] = createSignal<HTMLElement>()
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KDialog {...rest} open={open()} onOpenChange={setOpen}>
        <Show when={local.trigger}>
          <KDialog.Trigger class="zx-button" data-variant="outline" data-size="md">
            {local.trigger}
          </KDialog.Trigger>
        </Show>
        <KDialog.Portal>
          <KDialog.Overlay class="zx-solid-dialog-overlay" {...theme.attributes()} />
          <div class="zx-solid-dialog-positioner" data-surface={local.surface ?? 'modal'}>
            <KDialog.Content
              ref={setContent}
              class={cx('zx-modal zx-solid', local.class)}
              data-surface={local.surface ?? 'modal'}
              {...theme.attributes()}
              role={local.role ?? 'dialog'}
              onOpenAutoFocus={local.onOpenAutoFocus}
              onPointerDownOutside={(event) => {
                if (local.isDismissable === false) event.preventDefault()
              }}
              onEscapeKeyDown={(event) => {
                if (local.blockEscape) event.preventDefault()
              }}
            >
              <FloatingPortalMount.Provider value={content}>
                <div class="zx-dialog">
                  <header class="zx-dialog__header">
                    <KDialog.Title class="zx-dialog__title">{local.title}</KDialog.Title>
                    <Show when={local.role !== 'alertdialog'}>
                      <KDialog.CloseButton
                        class="zx-overlay-close"
                        aria-label={local.closeLabel ?? '关闭'}
                      >
                        <Icon name="close" />
                      </KDialog.CloseButton>
                    </Show>
                  </header>
                  <Show when={local.description}>
                    <KDialog.Description class="zx-dialog__description">
                      {local.description}
                    </KDialog.Description>
                  </Show>
                  <div class="zx-dialog__body">
                    {typeof local.children === 'function'
                      ? local.children({ close })
                      : local.children}
                  </div>
                </div>
              </FloatingPortalMount.Provider>
            </KDialog.Content>
          </div>
        </KDialog.Portal>
      </KDialog>
    </span>
  )
}
export function Modal(props: ModalProps) {
  return <DialogSurface {...props} />
}
export function Drawer(props: ModalProps) {
  return <DialogSurface {...props} surface="drawer" />
}
export function Sheet(props: ModalProps) {
  return <DialogSurface {...props} surface="sheet" />
}

export interface AlertDialogProps extends Omit<
  ModalProps,
  'children' | 'surface' | 'modal' | 'isDismissable' | 'closeLabel'
> {
  children?: JSX.Element
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
}

export function AlertDialog(props: AlertDialogProps) {
  const [local, rest] = splitProps(props, [
    'confirmLabel',
    'cancelLabel',
    'destructive',
    'onConfirm',
    'children',
    'open',
    'defaultOpen',
    'onOpenChange',
  ])
  const [open, setOpen] = controllable(
    () => local.open,
    local.defaultOpen ?? false,
    () => local.onOpenChange,
  )
  const [pending, setPending] = createSignal(false)
  const [error, setError] = createSignal<string>()
  let session = 0
  createComputed(() => {
    // Follow the actual visibility, including parent-driven controlled changes.
    open()
    session++
    setPending(false)
    setError(undefined)
  })
  let cancel: HTMLButtonElement | undefined
  return (
    <DialogSurface
      {...rest}
      role="alertdialog"
      isDismissable={false}
      open={open()}
      onOpenChange={setOpen}
      blockEscape={pending()}
      onOpenAutoFocus={(event) => {
        if (cancel) {
          cancel.focus()
          event.preventDefault()
        }
      }}
    >
      {({ close }: OverlayControls) => (
        <>
          {local.children}
          <Show when={error()}>
            <p class="zx-dialog__error" role="alert">
              {error()}
            </p>
          </Show>
          <footer class="zx-dialog__actions">
            <button
              ref={(element) => {
                cancel = element
              }}
              type="button"
              class="zx-overlay-action"
              disabled={pending()}
              onClick={close}
            >
              {local.cancelLabel ?? '取消'}
            </button>
            <button
              type="button"
              class="zx-overlay-action"
              data-variant={local.destructive ? 'danger' : 'solid'}
              aria-busy={pending() || undefined}
              disabled={pending()}
              onClick={async () => {
                if (pending()) return
                const active = session
                setPending(true)
                setError(undefined)
                try {
                  await local.onConfirm()
                  if (active === session) close()
                } catch (cause) {
                  if (active === session) {
                    setError(
                      cause instanceof Error && cause.message
                        ? cause.message
                        : '操作未完成，请重试。',
                    )
                  }
                } finally {
                  if (active === session) setPending(false)
                }
              }}
            >
              {pending() ? '处理中…' : (local.confirmLabel ?? '确认')}
            </button>
          </footer>
        </>
      )}
    </DialogSurface>
  )
}

export type PopoverProps = ComponentProps<typeof KPopover> & {
  trigger: JSX.Element
  title?: string
  description?: string
  class?: string
}
export function Popover(props: PopoverProps) {
  const [local, rest] = splitProps(props, ['trigger', 'title', 'description', 'class', 'children'])
  const theme = portalTheme()
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KPopover {...rest}>
        <KPopover.Trigger class="zx-button" data-variant="outline" data-size="md">
          {local.trigger}
        </KPopover.Trigger>
        <KPopover.Portal mount={theme.mount()}>
          <KPopover.Content
            class={cx('zx-popover zx-dialog zx-dialog--popover zx-solid', local.class)}
            {...theme.attributes()}
          >
            <Show when={local.title}>
              <KPopover.Title class="zx-dialog__title">{local.title}</KPopover.Title>
            </Show>
            <Show when={local.description}>
              <KPopover.Description class="zx-dialog__description">
                {local.description}
              </KPopover.Description>
            </Show>
            {local.children}
          </KPopover.Content>
        </KPopover.Portal>
      </KPopover>
    </span>
  )
}
export type TooltipProps = ComponentProps<typeof KTooltip> & {
  trigger: JSX.Element
  content: string
}
export function Tooltip(props: TooltipProps) {
  const [local, rest] = splitProps(props, ['trigger', 'content'])
  const theme = portalTheme()
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KTooltip {...rest}>
        <KTooltip.Trigger class="zx-button" data-variant="ghost" data-size="md">
          {local.trigger}
        </KTooltip.Trigger>
        <KTooltip.Portal mount={theme.mount()}>
          <KTooltip.Content class="zx-tooltip" {...theme.attributes()}>
            {local.content}
          </KTooltip.Content>
        </KTooltip.Portal>
      </KTooltip>
    </span>
  )
}
export interface DropdownItem {
  id: string
  label: string
  disabled?: boolean
  onSelect?: () => void
}
export type DropdownProps = ComponentProps<typeof KMenu> & {
  trigger: JSX.Element
  items: DropdownItem[]
  label?: string
}
export function Dropdown(props: DropdownProps) {
  const [local, rest] = splitProps(props, ['trigger', 'items', 'label'])
  const theme = portalTheme()
  return (
    <span ref={theme.ref} style={{ display: 'contents' }}>
      <KMenu {...rest}>
        <KMenu.Trigger class="zx-button" data-variant="outline" data-size="md">
          {local.trigger}
          <Icon name="chevron" />
        </KMenu.Trigger>
        <KMenu.Portal mount={theme.mount()}>
          <KMenu.Content
            class="zx-popover zx-menu zx-solid"
            aria-label={local.label ?? '操作'}
            {...theme.attributes()}
          >
            <For each={local.items}>
              {(item) => (
                <KMenu.Item class="zx-menu__item" disabled={item.disabled} onSelect={item.onSelect}>
                  {item.label}
                </KMenu.Item>
              )}
            </For>
          </KMenu.Content>
        </KMenu.Portal>
      </KMenu>
    </span>
  )
}

export interface ToastMessage {
  title: string
  description?: string
}
interface ToastEntry extends ToastMessage {
  id: number
}
const ToastContext = createContext<(message: ToastMessage) => void>()
export function ToastProvider(props: { children: JSX.Element; label?: string }) {
  const [messages, setMessages] = createSignal<ToastEntry[]>([])
  let sequence = 0
  const dismiss = (id: number) => {
    setMessages((current) => current.filter((item) => item.id !== id))
  }
  const publish = (message: ToastMessage) => {
    const id = ++sequence
    setMessages((current) => [...current, { ...message, id }])
    // Notifications remain available until dismissed: no reading-time assumptions.
  }
  return (
    <ToastContext.Provider value={publish}>
      {props.children}
      <section
        class="zx-toast-region zx-solid"
        aria-label={props.label ?? '通知'}
        aria-live="polite"
        aria-relevant="additions"
      >
        <For each={messages()}>
          {(message) => (
            <div class="zx-toast">
              <div class="zx-toast__content">
                <span class="zx-toast__title">{message.title}</span>
                <Show when={message.description}>
                  <span class="zx-toast__description">{message.description}</span>
                </Show>
              </div>
              <button
                class="zx-overlay-close"
                type="button"
                aria-label={`关闭 ${message.title}`}
                onClick={() => dismiss(message.id)}
              >
                <Icon name="close" />
              </button>
            </div>
          )}
        </For>
      </section>
    </ToastContext.Provider>
  )
}
export function useToast() {
  const publish = useContext(ToastContext)
  if (!publish) throw new Error('useToast must be used inside ToastProvider.')
  return publish
}
