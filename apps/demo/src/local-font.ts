import { useEffect, useId, useMemo, useState } from 'react'

const extensions = ['.woff2', '.woff', '.ttf', '.otf']
export const fontFileTypes = extensions.join(',')
const maxFontBytes = 32 * 1024 * 1024

type Selection =
  | { file: File; status: 'loading' | 'ready' }
  | {
      file: File
      status: 'error'
      error: string
    }

/** Each preview face belongs to the current file selection, never to saved settings. */
export function useLocalFont() {
  const family = `zx-preview-font-${useId().replace(/[^a-z\d_-]/gi, '-')}`
  const [selection, setSelection] = useState<Selection>()
  const file = selection?.file

  useEffect(() => {
    if (!file) return
    const controller = new AbortController()
    const { signal } = controller
    async function load(source: File) {
      function fail(error: string) {
        if (!signal.aborted)
          setSelection((current) =>
            current?.file === source ? { file: source, status: 'error', error } : current,
          )
      }
      const extension = source.name.toLowerCase().match(/\.[^.]+$/)?.[0]
      if (!extension || !extensions.includes(extension)) {
        fail('请选择 WOFF2、WOFF、TTF 或 OTF 文件。')
        return
      }
      if (source.size > maxFontBytes) {
        fail('字体文件不能超过 32 MiB。')
        return
      }
      try {
        const bytes = await source.arrayBuffer()
        if (signal.aborted) return
        const face = new FontFace(family, bytes)
        await face.load()
        if (signal.aborted) return
        document.fonts.add(face)
        signal.addEventListener('abort', () => document.fonts.delete(face), { once: true })
        setSelection((current) =>
          current?.file === source ? { file: source, status: 'ready' } : current,
        )
      } catch {
        fail('无法加载此字体，请尝试其他文件。')
      }
    }
    void load(file)
    return () => controller.abort()
  }, [file, family])

  return useMemo(
    () => ({
      name: selection?.file.name,
      loading: selection?.status === 'loading',
      error: selection?.status === 'error' ? selection.error : undefined,
      family: selection?.status === 'ready' ? family : undefined,
      setFile: (next: File | undefined) =>
        setSelection(next ? { file: next, status: 'loading' } : undefined),
    }),
    [family, selection],
  )
}
