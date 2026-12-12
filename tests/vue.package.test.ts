import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { expect, test } from '@lightning-js/lightning'

const library = resolve('packages/vue')
const pnpm = (args: string[], cwd: string) =>
  execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', args, {
    cwd,
    shell: process.platform === 'win32',
    encoding: 'utf8',
    timeout: 90_000,
  })

test('Vue tarball has separate native renderers, shared CSS and consumable types', () => {
  mkdirSync('test-results', { recursive: true })
  const fixture = mkdtempSync(resolve('test-results/vue-package-'))
  try {
    const archive = join(fixture, 'ui-kits-vue.tgz')
    pnpm(['pack', '--out', archive], library)
    const manifest = JSON.parse(readFileSync(join(library, 'package.json'), 'utf8'))
    writeFileSync(
      join(fixture, 'package.json'),
      JSON.stringify({
        type: 'module',
        private: true,
        dependencies: { [manifest.name]: `file:${archive}`, vue: manifest.peerDependencies.vue },
      }),
    )
    pnpm(
      ['install', '--ignore-workspace', '--ignore-scripts', '--no-lockfile', '--prefer-offline'],
      fixture,
    )
    writeFileSync(
      join(fixture, 'check.mjs'),
      `
      import assert from 'node:assert/strict'
      import { readFileSync } from 'node:fs'
      import { createSSRApp, h } from 'vue'
      import { renderToString } from 'vue/server-renderer'
      import * as vdom from '@zixiao-labs/ui-kits-vue'
      import { createTheme } from '@zixiao-labs/ui-kits-vue/theme'
      for (const name of Object.keys(vdom)) assert.ok(!vdom[name].__vapor, name)
      // Node's Vue entry does not expose Vapor compiler helpers. The browser
      // suites execute this artifact; check the packed entry resolves without SSR.
      const vapor = readFileSync(new URL(import.meta.resolve('@zixiao-labs/ui-kits-vue/vapor')), 'utf8')
      assert.match(vapor, /defineVaporComponent/)
      const html = await renderToString(createSSRApp({
        render: () => h(vdom.Button, { loading: true }, { default: () => 'Vue tarball' }),
      }))
      assert.match(html, /aria-busy="true"/)
      assert.match(html, /\\bdisabled\\b/)
      assert.match(html, /zx-button__spinner.*Vue tarball/)
      assert.ok(createTheme()['--zx-accent'])
      for (const name of ['styles.css', 'base.css', 'tailwind.css', 'css/vue.css', 'themes/hepo.css']) {
        assert.match(readFileSync(new URL(import.meta.resolve('@zixiao-labs/ui-kits-vue/' + name)), 'utf8'), /zx-/)
      }
    `,
    )
    execFileSync(process.execPath, ['check.mjs'], { cwd: fixture, encoding: 'utf8' })
    writeFileSync(
      join(fixture, 'consumer.ts'),
      `
      import { Button, type ButtonVariant } from '@zixiao-labs/ui-kits-vue'
      import { TextField } from '@zixiao-labs/ui-kits-vue/vapor'
      import { createTheme } from '@zixiao-labs/ui-kits-vue/theme'
      const variant: ButtonVariant = 'outline'
      const props: InstanceType<typeof Button>['$props'] = { variant, loading: true }
      const field: InstanceType<typeof TextField>['$props'] = { label: 'Name', modelValue: 'Vue' }
      // @ts-expect-error arbitrary variants are not part of the contract
      const wrong: InstanceType<typeof Button>['$props'] = { variant: 'invalid' }
      void [props, field, wrong, createTheme()]
    `,
    )
    for (const [module, moduleResolution] of [
      ['ESNext', 'Bundler'],
      ['NodeNext', 'NodeNext'],
    ]) {
      expect(
        execFileSync(
          process.execPath,
          [
            join(library, 'node_modules/typescript/lib/tsc.js'),
            '--noEmit',
            '--strict',
            '--skipLibCheck',
            '--target',
            'ES2022',
            '--module',
            module,
            '--moduleResolution',
            moduleResolution,
            'consumer.ts',
          ],
          { cwd: fixture, encoding: 'utf8' },
        ),
      ).toBe('')
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})
