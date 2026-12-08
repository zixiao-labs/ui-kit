import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import type { Context, CSSProperties, ReactNode } from 'react'
import type {} from '@nasti-toolchain/nasti/client'
import {
  brandTheme,
  createFontTokens,
  createTheme,
  isFontFamily,
  zixiaoDarkColors,
} from '@zixiao-labs/ui-kits-react/theme'
import type { FontOptions, ThemeOptions } from '@zixiao-labs/ui-kits-react/theme'
import { isStyleName, styleOptions, type StyleName } from './style-options'
import { useLocalFont } from './local-font'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface ThemeSettings {
  primary: string
  secondary: string
  radius: number
  customized: boolean
  mode: ThemeMode
  style: StyleName
  preview: StyleName | 'inherit'
  darkOptimized: boolean
  fontFamily: string
  displayFontFamily: string
}

const defaults: ThemeSettings = {
  ...brandTheme,
  customized: false,
  mode: 'system',
  style: 'clean',
  preview: 'inherit',
  darkOptimized: false,
  fontFamily: '',
  displayFontFamily: '',
}
const storageKey = 'zx-ui-theme-v1'
const systemThemeQuery = '(prefers-color-scheme: dark)'

function readSettings(value: unknown): ThemeSettings | undefined {
  if (!value || typeof value !== 'object') return undefined
  const item = value as Partial<ThemeSettings> & { dark?: boolean }
  if (
    !(
      typeof item.primary === 'string' &&
      /^#[\da-f]{6}$/i.test(item.primary) &&
      typeof item.secondary === 'string' &&
      /^#[\da-f]{6}$/i.test(item.secondary) &&
      typeof item.radius === 'number' &&
      Number.isFinite(item.radius) &&
      item.radius >= 0 &&
      item.radius <= 32 &&
      typeof item.customized === 'boolean'
    )
  )
    return undefined
  // Preserve explicit light/dark preferences saved before system mode was added.
  const mode =
    item.mode ?? (typeof item.dark === 'boolean' ? (item.dark ? 'dark' : 'light') : undefined)
  if (mode !== 'light' && mode !== 'dark' && mode !== 'system') return undefined
  return {
    primary: item.primary,
    secondary: item.secondary,
    radius: item.radius,
    customized: item.customized,
    mode,
    style: isStyleName(item.style) ? item.style : 'clean',
    preview: isStyleName(item.preview) ? item.preview : 'inherit',
    darkOptimized: item.darkOptimized === true,
    fontFamily: isFontFamily(item.fontFamily) ? item.fontFamily.trim() : '',
    displayFontFamily: isFontFamily(item.displayFontFamily) ? item.displayFontFamily.trim() : '',
  }
}

export function isZixiaoTheme(settings: ThemeSettings) {
  return settings.customized
    ? settings.primary.toLowerCase() === brandTheme.primary &&
        settings.secondary.toLowerCase() === brandTheme.secondary
    : settings.style === 'clean'
}

export function getThemeOptions(settings: ThemeSettings): ThemeOptions {
  return {
    primary: settings.primary,
    secondary: settings.secondary,
    radius: settings.radius,
    ...(settings.darkOptimized && isZixiaoTheme(settings) ? { darkColors: zixiaoDarkColors } : {}),
    ...(settings.fontFamily ? { fontFamily: settings.fontFamily } : {}),
    ...(settings.displayFontFamily ? { displayFontFamily: settings.displayFontFamily } : {}),
  }
}

export function getThemePreview(
  settings: ThemeSettings,
  dark: boolean,
  localFonts: FontOptions = {},
) {
  const customColors =
    settings.customized || (dark && settings.darkOptimized && isZixiaoTheme(settings))
  const options = getThemeOptions(settings)
  const fonts = createFontTokens(options)
  const portable = customColors
    ? createTheme(options, dark)
    : Object.keys(fonts).length
      ? fonts
      : undefined
  const body = localFonts.fontFamily
  const display = localFonts.displayFontFamily
  // Temporary faces precede the configured fallback stacks and never enter copied code.
  const systemStack = 'system-ui, sans-serif'
  const bodyStack = body ? `${body}, ${fonts['--zx-font'] ?? systemStack}` : undefined
  const displayFallback = settings.displayFontFamily
    ? fonts['--zx-font-display']
    : (bodyStack ?? fonts['--zx-font-display'])
  const displayStack = display
    ? `${display}, ${displayFallback ?? systemStack}`
    : settings.displayFontFamily
      ? undefined
      : bodyStack
  const tokens =
    bodyStack || displayStack
      ? {
          ...portable,
          ...(bodyStack ? { '--zx-font': bodyStack } : {}),
          ...(displayStack ? { '--zx-font-display': displayStack } : {}),
        }
      : portable
  return {
    tokens,
    expression: portable
      ? customColors
        ? `createTheme(${JSON.stringify(options)}, ${dark})`
        : `${JSON.stringify(portable)} as CSSProperties`
      : undefined,
    import: portable
      ? customColors
        ? "\nimport { createTheme } from '@zixiao-labs/ui-kits-react/theme'"
        : "\nimport type { CSSProperties } from 'react'"
      : '',
  }
}

function subscribeToSystemTheme(onChange: () => void) {
  const query = window.matchMedia(systemThemeQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function getSystemDark() {
  return window.matchMedia(systemThemeQuery).matches
}

function getServerDark() {
  return false
}

interface ThemeState {
  settings: ThemeSettings
  dark: boolean
  update: (values: Partial<ThemeSettings>) => void
  selectStyle: (style: StyleName) => void
  reset: () => void
  sampleStyle: (typeof styleOptions)[number]
  previewStyle: CSSProperties | undefined
  previewExpression: string | undefined
  previewImport: string
  localFonts: FontOptions
  bodyFontFile: ReturnType<typeof useLocalFont>
  displayFontFile: ReturnType<typeof useLocalFont>
  storageError: boolean
}

// Partial refreshes can mix old consumers with a re-evaluated provider module.
// Persist only the Context identity in HMR data, never per-provider theme state.
const ThemeContext: Context<ThemeState | null> =
  import.meta.hot?.data.themeContext ?? createContext<ThemeState | null>(null)
if (import.meta.hot) import.meta.hot.data.themeContext = ThemeContext

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(defaults)
  const [storageError, setStorageError] = useState(false)
  const bodyFontFile = useLocalFont()
  const displayFontFile = useLocalFont()
  const body = bodyFontFile.family
  const display = displayFontFile.family
  const localFonts = useMemo<FontOptions>(
    () => ({ fontFamily: body, displayFontFamily: display }),
    [body, display],
  )
  const systemDark = useSyncExternalStore(subscribeToSystemTheme, getSystemDark, getServerDark)
  const dark = settings.mode === 'system' ? systemDark : settings.mode === 'dark'
  const themePreview = useMemo(
    () => getThemePreview(settings, dark, localFonts),
    [settings, dark, localFonts],
  )
  const { tokens } = themePreview
  // Browser-only storage is intentionally hydrated after the matching SSR render.
  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    try {
      const stored = readSettings(JSON.parse(localStorage.getItem(storageKey) ?? 'null'))
      if (stored) setSettings(stored)
    } catch {
      setStorageError(true)
    }
  }, [])
  /* oxlint-enable react/set-state-in-effect */
  useEffect(() => {
    const root = document.documentElement
    root.dataset.zxStyle = settings.style
    if (settings.style === 'endfield') root.dataset.arkTheme = 'endfield'
    else root.removeAttribute('data-ark-theme')
    root.dataset.arkDepth = 'moderate'
    root.dataset.zxColorMode = dark ? 'dark' : 'light'
    for (const [key, value] of Object.entries(tokens ?? {})) root.style.setProperty(key, value)
    return () => {
      for (const key of Object.keys(tokens ?? {})) root.style.removeProperty(key)
      root.removeAttribute('data-zx-color-mode')
    }
  }, [dark, tokens, settings.style])
  const value = useMemo<ThemeState>(() => {
    const useOverrides = settings.preview === 'inherit' || settings.preview === settings.style
    const save = (next: ThemeSettings) => {
      setSettings(next)
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
        setStorageError(false)
      } catch {
        setStorageError(true)
      }
    }
    return {
      settings,
      dark,
      update: (values) => save({ ...settings, ...values }),
      selectStyle: (style) => {
        const preset = styleOptions.find((item) => item.id === style)!
        save({
          ...settings,
          style,
          primary: preset.primary,
          secondary: preset.secondary,
          radius: preset.radius,
          customized: false,
        })
      },
      reset: () => {
        save(defaults)
        bodyFontFile.setFile(undefined)
        displayFontFile.setFile(undefined)
      },
      sampleStyle: styleOptions.find(
        (item) => item.id === (settings.preview === 'inherit' ? settings.style : settings.preview),
      )!,
      previewStyle: useOverrides ? (tokens as CSSProperties | undefined) : undefined,
      previewExpression: useOverrides ? themePreview.expression : undefined,
      previewImport: useOverrides ? themePreview.import : '',
      localFonts,
      bodyFontFile,
      displayFontFile,
      storageError,
    }
  }, [
    settings,
    dark,
    tokens,
    storageError,
    themePreview,
    localFonts,
    bodyFontFile,
    displayFontFile,
  ])
  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires ThemeProvider')
  return context
}
