import { fileURLToPath } from 'node:url'
import { defineConfig } from '@nasti-toolchain/nasti'

export default defineConfig({
  framework: 'vue',
  plugins: [
    {
      name: 'ui-kits-renderer',
      config(_config, { mode }) {
        const vapor = mode === 'vapor'
        const entry = vapor ? '@zixiao-labs/ui-kits-vue/vapor' : '@zixiao-labs/ui-kits-vue'
        return {
          resolve: { alias: { '#ui-kit': fileURLToPath(import.meta.resolve(entry)) } },
        }
      },
      configEnvironment(_name, _options, { mode }) {
        return { vue: { features: { vapor: mode === 'vapor' } } }
      },
    },
  ],
})
