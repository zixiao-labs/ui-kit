import { fileURLToPath } from 'node:url'
import { defineConfig } from '@nasti-toolchain/nasti'

export default defineConfig({
  framework: 'vue',
  plugins: [
    {
      name: 'ui-kits-renderer',
      config(_config, { command, mode }) {
        const vapor = mode === 'vapor'
        const entry = vapor ? '@zixiao-labs/ui-kits-vue/vapor' : '@zixiao-labs/ui-kits-vue'
        // Edit SFCs live in dev; exercise the actual package artifacts in production.
        const source = new URL('../../packages/vue/src/index.ts', import.meta.url)
        return {
          resolve: {
            alias: {
              '@ui-kit/components': fileURLToPath(
                command === 'build' ? import.meta.resolve(entry) : source,
              ),
            },
          },
        }
      },
      configEnvironment(_name, _options, { mode }) {
        return { vue: { features: { vapor: mode === 'vapor' } } }
      },
    },
  ],
})
