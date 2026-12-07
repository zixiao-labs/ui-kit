import { afterAll, beforeAll, expect, test } from '@lightning-js/lightning'
import { chromium, webkit } from 'playwright'
import type { Browser } from 'playwright'
import { startDemo } from './dev-server'

let browser: Browser
beforeAll(async () => {
  browser = await (process.env.UI_KITS_TEST_WEBKIT ? webkit : chromium).launch()
})
afterAll(async () => browser?.close())

for (const [framework, packageName] of [
  ['React', '@zixiao-labs/ui-kits-demo'],
  ['Solid', '@zixiao-labs/ui-kits-solid-demo'],
]) {
  test(`${framework} Card command palette supports search, keyboard, pointer and narrow layouts`, async () => {
    const demo = await startDemo(packageName)
    const page = await browser.newPage({
      viewport: { width: 320, height: 844 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5000)
    try {
      await page.goto(`${demo.url}/?component=Card`)
      const palette = page.locator('.zx-card[data-variant="command-palette"]')
      const search = palette.getByRole('searchbox', { name: '搜索命令' })
      const commands = palette.getByRole('button')
      const status = palette.getByRole('status')
      await search.waitFor()
      expect(await commands.count()).toBe(4)
      expect(await page.locator('.zx-card[data-variant="outline"]').count()).toBeGreaterThan(0)
      expect(
        await palette.evaluate((element) => {
          const { left, right } = element.getBoundingClientRect()
          return left >= 0 && right <= innerWidth && element.scrollWidth <= element.clientWidth
        }),
      ).toBe(true)

      await search.press('ArrowDown')
      await page.keyboard.press('ArrowDown')
      const terminal = palette.getByRole('button', { name: '切换终端' })
      expect(await terminal.evaluate((element) => element === document.activeElement)).toBe(true)
      expect(await terminal.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe(
        'solid',
      )
      await page.keyboard.press('Enter')
      await expect.poll(() => status.textContent()).toBe('已选择：切换终端')

      await search.fill('  FORMAT  ')
      await expect.poll(() => commands.count()).toBe(1)
      await search.press('Enter')
      await expect.poll(() => status.textContent()).toBe('已选择：格式化文档')

      await search.fill('火星')
      await expect.poll(() => commands.count()).toBe(0)
      expect(await palette.getByText(/没有匹配的命令/).isVisible()).toBe(true)
      await search.press('Enter')
      expect(await status.textContent()).toBe('0 条命令')

      await search.fill('文件')
      await palette.getByRole('button', { name: '转到文件' }).click()
      await expect.poll(() => status.textContent()).toBe('已选择：转到文件')
    } finally {
      await page.close()
      demo.close()
    }
  })
}
