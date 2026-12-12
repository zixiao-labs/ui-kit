import { createHash } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { compileScript, parse } from '@vue/compiler-sfc'
import { build } from 'rolldown'

// Same SFCs and declarations, independently compiled for the two Vue renderers.
const root = new URL('../', import.meta.url)
await rm(new URL('dist/', root), { recursive: true, force: true })
await build(
  ['vdom', 'vapor'].map((mode) => ({
    cwd: fileURLToPath(root),
    input: mode === 'vdom' ? { index: 'src/index.ts', theme: 'src/theme.ts' } : 'src/index.ts',
    output: { dir: fileURLToPath(new URL(`dist/${mode}`, root)), format: 'esm', sourcemap: true },
    platform: 'neutral',
    external: ['vue', '@material/material-color-utilities'],
    plugins: [
      {
        name: `vue-${mode}`,
        transform: {
          filter: { id: /\.vue$/ },
          handler(source, filename) {
            const { descriptor, errors } = parse(source, { filename })
            if (errors.length) this.error(String(errors[0]))
            // Components have no scoped CSS; the ID only needs to identify the SFC.
            const id = createHash('sha256').update(source).digest('hex').slice(0, 12)
            const output = compileScript(descriptor, {
              id,
              inlineTemplate: true,
              vapor: mode === 'vapor',
            })
            return { code: output.content, map: output.map, moduleType: 'ts' }
          },
        },
      },
    ],
  })),
)
