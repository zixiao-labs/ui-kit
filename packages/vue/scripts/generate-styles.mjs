import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { bundleStyles } from '../../shared/styles.mjs'

const source = new URL('../../react/src/', import.meta.url)
const output = new URL('../styles/', import.meta.url)
await mkdir(new URL('css/', output), { recursive: true })
const { base, styles } = await bundleStyles(source)
const bridge = await readFile(new URL('../src/vue.css', import.meta.url), 'utf8')
await Promise.all([
  writeFile(new URL('base.css', output), `${base}\n${bridge}`),
  writeFile(new URL('styles.css', output), `${styles}\n${bridge}`),
  writeFile(new URL('css/vue.css', output), bridge),
  cp(new URL('themes/', source), new URL('themes/', output), { recursive: true }),
  cp(new URL('optional/tailwind.css', source), new URL('tailwind.css', output)),
  ...['foundation', 'display', 'forms', 'navigation', 'pickers', 'motion', 'effects'].map((name) =>
    cp(new URL(`${name}.css`, source), new URL(`css/${name}.css`, output)),
  ),
])
