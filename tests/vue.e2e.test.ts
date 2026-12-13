import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { afterAll, beforeAll, expect, test } from '@lightning-js/lightning'
import { chromium, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { startDemo } from './dev-server'

let browser: Browser
const modes = ['vdom', 'vapor'] as const
const servers = new Map<(typeof modes)[number], Awaited<ReturnType<typeof startDemo>>>()
const evidence = 'test-results/framework-review'

beforeAll(async () => {
  execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['build:vue'], {
    shell: process.platform === 'win32',
    timeout: 25_000,
  })
  mkdirSync(evidence, { recursive: true })
  browser = await (process.env.UI_KITS_TEST_WEBKIT ? webkit : chromium).launch()
  for (const mode of modes) {
    servers.set(
      mode,
      await startDemo('@zixiao-labs/ui-kits-vue-demo', [
        'exec',
        'nasti',
        'preview',
        '--outDir',
        `dist/${mode}`,
      ]),
    )
  }
})

afterAll(async () => {
  await browser?.close()
  for (const server of servers.values()) server.close()
})

for (const mode of modes) {
  test(`Vue ${mode} development serves components from workspace source`, async () => {
    const server = await startDemo(
      '@zixiao-labs/ui-kits-vue-demo',
      mode === 'vapor' ? ['dev', '--mode', 'vapor'] : ['dev'],
    )
    try {
      const page = await browser.newPage()
      try {
        const source = page.waitForResponse((response) =>
          new URL(response.url()).pathname.endsWith('/packages/vue/src/Button.vue'),
        )
        await page.goto(server.url)
        expect((await source).ok()).toBe(true)
        await page.getByRole('button', { name: '保存项目' }).waitFor()
        expect(await page.locator('main').getAttribute('data-renderer')).toBe(
          mode === 'vdom' ? 'VDOM' : 'Vapor',
        )
      } finally {
        await page.close()
      }
    } finally {
      server.close()
    }
  })

  test(`Vue ${mode} edits a project, uses native modal focus and navigates by keyboard`, async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    try {
      await page.goto(servers.get(mode)!.url)
      await page.getByRole('heading', { name: '项目交付工作台' }).waitFor()
      expect(await page.locator('main').getAttribute('data-renderer')).toBe(
        mode === 'vdom' ? 'VDOM' : 'Vapor',
      )
      await page.screenshot({
        path: `${evidence}/vue-${mode}-${browser.browserType().name()}-light.png`,
      })
      const project = page.getByLabel('项目名称')
      await project.fill('')
      await page.getByRole('button', { name: '保存项目' }).click()
      expect(
        await project.evaluate((element) => (element as HTMLInputElement).validity.valueMissing),
      ).toBe(true)
      await project.fill('山麓图册')
      const delivery = page.getByRole('checkbox', { name: '交付更新' })
      await page.getByText('交付更新', { exact: true }).click()
      expect(await delivery.isChecked()).toBe(true)
      expect(
        await page
          .locator('form')
          .evaluate((form) => new FormData(form as HTMLFormElement).getAll('notifications')),
      ).toEqual(['review', 'delivery'])
      await page.getByRole('button', { name: '保存项目' }).click()
      await page.getByText('已保存：山麓图册', { exact: true }).waitFor()
      await page.getByRole('switch', { name: '模拟保存中' }).press('Space')
      const save = page.getByRole('button', { name: '保存项目' })
      expect(await save.isDisabled()).toBe(true)
      expect(await save.getAttribute('aria-busy')).toBe('true')
      const trigger = page.getByRole('button', { name: '预览摘要' })
      await trigger.focus()
      await trigger.press('Enter')
      const dialog = page.getByRole('dialog', { name: '项目摘要' })
      await dialog.waitFor()
      expect(await dialog.textContent()).toContain('山麓图册')
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(
        true,
      )
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      expect(await trigger.evaluate((element) => document.activeElement === element)).toBe(true)
      await page.getByRole('tab', { name: '项目设置' }).press('ArrowRight')
      expect(await page.getByRole('tab', { name: '交付记录' }).getAttribute('aria-selected')).toBe(
        'true',
      )
      await page.getByRole('button', { name: '下一页' }).click()
      expect(await page.locator('[aria-current=page]').textContent()).toBe('2')
      expect(errors).toEqual([])
    } finally {
      await page.close()
    }
  })

  test(`Vue ${mode} preserves theme and fits the mobile viewport`, async () => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    try {
      await page.goto(servers.get(mode)!.url)
      await page.getByRole('switch', { name: 'Endfield 风格' }).press('Space')
      await page.getByRole('switch', { name: '深色' }).press('Space')
      expect(await page.locator('main').getAttribute('data-zx-style')).toBe('endfield')
      expect(await page.locator('main').getAttribute('data-zx-color-mode')).toBe('dark')
      await page.screenshot({
        path: `${evidence}/vue-${mode}-${browser.browserType().name()}-dark-mobile.png`,
        fullPage: true,
      })
      const trigger = page.getByRole('button', { name: '预览摘要' })
      await trigger.click()
      const dialog = page.getByRole('dialog', { name: '项目摘要' })
      await dialog.waitFor()
      expect(await dialog.evaluate((element) => getComputedStyle(element).colorScheme)).toBe('dark')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      await page.screenshot({
        path: `${evidence}/vue-${mode}-${browser.browserType().name()}-dialog-mobile.png`,
      })
      await dialog.getByRole('button', { name: '返回编辑' }).click()
      await dialog.waitFor({ state: 'hidden' })
      await page.getByRole('button', { name: '归档清单' }).click()
      await page.getByText('组件规格、主题配置和回归截图').waitFor()
    } finally {
      await page.close()
    }
  })
}
