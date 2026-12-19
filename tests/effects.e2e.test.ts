import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from '@lightning-js/lightning'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import type { Browser, Page } from 'playwright'
import { startDemo } from './dev-server'
import { chooseDemoSelect } from './select-helpers'

let app: Awaited<ReturnType<typeof startDemo>>
let browser: Browser
let page: Page
let errors: string[]
const softwareGpu = process.platform === 'linux' || process.env.UI_KITS_TEST_SOFTWARE_GPU === '1'
// Cold SwiftShader startup includes lazy module loading, device creation and
// native pipeline compilation; it must not share the 7s UI interaction budget.
const gpuReadyTimeout = 30_000

interface ShadowStats {
  requests: number
  devices: number
  pipelines: number
  compiled: number
  destroyed: number
  submits: number
  adapter: string
}

beforeAll(async () => {
  app = await startDemo()
  browser = await chromium.launch({
    // CI uses Xvfb: exercise actual canvas presentation, not a headless-only
    // compositor path that may omit software WebGPU surfaces on Linux.
    headless: process.env.UI_KITS_TEST_GPU_HEADED !== '1',
    args: [
      '--enable-unsafe-webgpu',
      // Keep ANGLE and WebGPU on SwiftShader rather than a runner's absent GPU.
      ...(softwareGpu
        ? [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--use-webgpu-adapter=swiftshader',
            '--enable-unsafe-swiftshader',
          ]
        : process.platform === 'darwin'
          ? ['--use-angle=metal']
          : []),
      // Linux needs Vulkan-backed shared images to present WebGPU canvases.
      // SwiftShader GLES alone submits a frame, then loses the native device.
      ...(process.platform === 'linux'
        ? ['--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface']
        : []),
      '--use-mock-keychain',
      '--password-store=basic',
    ],
  })
})
afterAll(async () => {
  try {
    await browser?.close()
  } finally {
    app?.close()
  }
})
beforeEach(async () => {
  page = await browser.newPage({
    baseURL: app.url,
    viewport: { width: 1440, height: 1100 },
    colorScheme: 'light',
  })
  page.setDefaultTimeout(7000)
  // A cold dev graph can take longer to load under software GPU/CPU emulation.
  // Keep navigation separate from the shorter UI interaction deadline.
  page.setDefaultNavigationTimeout(30_000)
  // Headed Chromium requests this optional browser-chrome asset automatically.
  // The workbench has no favicon; keep that unrelated 404 out of console assertions.
  await page.context().route('**/favicon.ico', (route) => route.fulfill({ status: 204 }))
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
})
afterEach(async () => {
  try {
    expect(errors).toEqual([])
  } finally {
    await page?.context().close()
  }
})

const sample = () => page.getByTestId('effect-sample')
const lab = (name = 'Card') => page.getByRole('region', { name: `${name} 可选效果` })
async function chooseEffect(label: string, option: string) {
  await page.getByRole('button', { name: new RegExp(label) }).click()
  const menu = page.getByRole('listbox', { name: new RegExp(label) })
  await menu.getByRole('option', { name: option, exact: true }).click()
  await menu.waitFor({ state: 'detached' })
}
async function open(name = 'Card') {
  await page.goto(`/?component=${name}`)
  // The shell's client effect can run before the route's Suspense boundary
  // hydrates. Select the existing default as a real, state-preserving action
  // before screenshots mutate input caret styles on the SSR tree.
  await page.locator('html[data-zx-color-mode]').waitFor({ state: 'attached' })
  await lab(name).getByRole('checkbox', { name: 'GPU 阴影' }).waitFor()
  await chooseEffect('背景纹路', '无纹路')
}
async function renderer() {
  return sample().getAttribute('data-zx-shadow-renderer')
}
async function gpuShadowState() {
  return page.evaluate(() => {
    const node = document.querySelector('[data-testid="effect-sample"]')
    return {
      renderer: node?.getAttribute('data-zx-shadow-renderer'),
      error: node?.getAttribute('data-zx-shadow-error'),
      deviceLoss: (window as unknown as { shadowDeviceLoss?: string }).shadowDeviceLoss ?? null,
      stats: (window as unknown as { shadowStats?: ShadowStats }).shadowStats,
      visibility: document.visibilityState,
      shadow: node?.getAttribute('data-zx-shadow'),
      canvas: !!node?.querySelector('canvas'),
      bounds: node?.getBoundingClientRect().toJSON(),
      viewport: { width: innerWidth, height: innerHeight },
    }
  })
}
async function waitForGpuShadow() {
  // The renderer intentionally pauses offscreen/hidden hosts. Clicking a control
  // can scroll the sample out of view, especially after toggles on narrow screens.
  await page.bringToFront()
  await sample().scrollIntoViewIfNeeded()
  try {
    await page.waitForFunction(
      () => {
        const node = document.querySelector('[data-testid="effect-sample"]')
        return (
          node?.hasAttribute('data-zx-shadow-renderer') ||
          node?.hasAttribute('data-zx-shadow-error') ||
          'shadowDeviceLoss' in window
        )
      },
      undefined,
      { timeout: gpuReadyTimeout, polling: 100 },
    )
  } catch (cause) {
    throw new Error(
      `GPU shadow readiness timed out:\n${JSON.stringify(await gpuShadowState(), null, 2)}`,
      { cause },
    )
  }
  // Device loss removes the renderer attribute without being a shader error.
  // Fail with its reason instead of waiting for a ready flag that can never arrive.
  expect(await gpuShadowState()).toMatchObject({ renderer: 'gpu', error: null, deviceLoss: null })
}
async function screenshot(name: string, component = 'Card') {
  if (!process.env.UI_KITS_SCREENSHOT_DIR) return
  await mkdir(process.env.UI_KITS_SCREENSHOT_DIR, { recursive: true })
  await lab(component).screenshot({ path: join(process.env.UI_KITS_SCREENSHOT_DIR, `${name}.png`) })
}

test('default components request no GPU chunk and all effects are explicit, composable and resettable', async () => {
  const chunks: string[] = []
  page.on('request', (request) => {
    // Nasti may preload optimized dependencies while discovering its dev graph.
    // The optional backend itself must not execute or request an adapter.
    if (/gpu-shadow|shadow\.shader/.test(request.url())) chunks.push(request.url())
  })
  await page.addInitScript(() => {
    if (!navigator.gpu) return
    const original = navigator.gpu.requestAdapter.bind(navigator.gpu)
    navigator.gpu.requestAdapter = (options) => {
      Object.assign(window, { unexpectedAdapterRequest: true })
      return original(options)
    }
  })
  await open()
  expect(await page.locator('[data-zx-effects]').count()).toBe(0)
  expect(await page.locator('canvas').count()).toBe(0)
  expect(chunks).toEqual([])
  expect(await page.evaluate(() => 'unexpectedAdapterRequest' in window)).toBe(false)
  for (const name of ['指针倾斜', '深色背光', '液态玻璃']) {
    await lab().getByRole('checkbox', { name }).check()
  }
  expect(await sample().getAttribute('data-variant')).toBe('outline')
  expect(await sample().getAttribute('data-zx-tilt')).toBe('true')
  expect(await sample().locator('canvas').count()).toBe(0)
  expect(chunks).toEqual([])
  await lab().getByRole('button', { name: '添加素材', exact: true }).click()
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  expect(await sample().getAttribute('data-zx-effects')).toBe(null)
  expect(await sample().locator('[aria-hidden="true"]').count()).toBe(1) // action icon only
  expect(await page.locator('.component-demo [data-zx-effects]').count()).toBe(0)
})

test('optional patterns stay local, have distinct geometry and survive dark/mobile/reflow without intercepting actions', async () => {
  await open()
  expect(await page.locator('.zx-pattern-ink').count()).toBe(0)
  const paths = new Set<string>()
  for (const [id, label] of [
    ['hui', '回纹 · 连续折线'],
    ['yunlei', '云雷纹 · 方圆回旋'],
    ['lei', '雷纹 · 丁形勾连'],
  ]) {
    await chooseEffect('背景纹路', label)
    const stage = page.locator('.effects-stage')
    expect(await stage.getAttribute('data-zx-pattern')).toBe(id)
    paths.add((await stage.locator('pattern path').getAttribute('d'))!)
    expect(
      await stage
        .locator('.zx-pattern-ink')
        .evaluate((node) => getComputedStyle(node).pointerEvents),
    ).toBe('none')
    expect(await page.locator('.component-demo .zx-pattern-ink').count()).toBe(0)
    await lab().getByRole('button', { name: '添加素材', exact: true }).click()
    expect(await lab().locator('code').textContent()).toContain(`pattern="${id}"`)
    await screenshot(`patterns-${id}-light`)
  }
  expect(paths.size).toBe(3)
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 3 份素材')
  await chooseEffect('效果样本明暗', '深色')
  await screenshot('patterns-lei-dark')
  await page.setViewportSize({ width: 390, height: 844 })
  await screenshot('patterns-mobile')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.setViewportSize({ width: 720, height: 450 })
  await screenshot('patterns-200-reflow')
  await page.emulateMedia({ forcedColors: 'active' })
  expect(
    await page.locator('.zx-pattern-ink').evaluate((node) => getComputedStyle(node).display),
  ).toBe('none')
  await page.emulateMedia({ forcedColors: 'none' })
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  expect(await page.locator('.zx-pattern-ink').count()).toBe(0)
})

test('Glisse initializes only on opt-in and keeps native actions and focus through resize', async () => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind: string, ...args: unknown[]) {
      if (kind === '2d') document.documentElement.setAttribute('data-canvas-2d-requested', '')
      return Reflect.apply(context, this, [kind, ...args])
    }
  })
  await open()
  expect(await page.locator('[data-zx-glass]').count()).toBe(0)
  expect(await page.locator('html[data-canvas-2d-requested]').count()).toBe(0)
  await chooseEffect('背景纹路', '云雷纹 · 方圆回旋')
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await sample().and(page.locator('[data-zx-glass-renderer="glisse"]')).waitFor()
  await expect.poll(() => glassFilter()).toContain('zx-glisse-backdrop-')
  expect(await page.locator('html[data-canvas-2d-requested]').count()).toBe(1)
  await lab().getByRole('button', { name: '添加素材', exact: true }).click()
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  const button = lab().getByRole('button', { name: '添加素材', exact: true })
  await button.focus()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await button.evaluate((node) => node === document.activeElement)).toBe(true)
  await button.press('Enter')
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 2 份素材')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await screenshot('patterns-liquid-glass-mobile')
  await page.setViewportSize({ width: 1440, height: 1100 })
  await screenshot('patterns-liquid-glass-desktop')
  await chooseEffect('效果样本明暗', '深色')
  await screenshot('patterns-liquid-glass-dark')
  expect(await lab().locator('code').textContent()).toContain('glass: true')
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  expect(await page.locator('[data-zx-glass]').count()).toBe(0)
  expect(await page.locator('filter[id^="zx-glisse-backdrop-"]').count()).toBe(0)
})

function glassFilter() {
  return sample().evaluate((node) => getComputedStyle(node).backdropFilter)
}

test('the transparency slider changes the glass tint only and copies and resets the setting', async () => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await open()
  const slider = lab().getByRole('slider', { name: '玻璃透明度' })
  expect(await slider.count()).toBe(0)
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await expect.poll(glassFilter).toContain('zx-glisse-backdrop-')
  const filter = await glassFilter()
  const tint = () =>
    sample().evaluate((node) => {
      const { backgroundColor, opacity } = getComputedStyle(node)
      const ink = document.createElement('canvas').getContext('2d')!
      ink.fillStyle = backgroundColor
      ink.fillRect(0, 0, 1, 1)
      return { alpha: ink.getImageData(0, 0, 1, 1).data[3], opacity }
    })
  const setting = () =>
    sample().evaluate((node) => getComputedStyle(node).getPropertyValue('--zx-effect-glass-tint'))
  expect(await slider.inputValue()).toBe('0.3')
  expect(await setting()).toBe('70%')
  const defaultTint = await tint()
  await slider.press('Home')
  expect(await slider.inputValue()).toBe('0')
  expect(await tint()).toEqual({ alpha: 255, opacity: '1' })
  await slider.press('End')
  expect(await slider.inputValue()).toBe('1')
  expect(await tint()).toEqual({ alpha: 0, opacity: '1' })
  expect(await glassFilter()).toBe(filter)
  await slider.press('ArrowLeft')
  expect(await setting()).toBe('5%')
  await lab().getByRole('button', { name: '复制效果代码' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "'--zx-effect-glass-tint': '5%'",
  )
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  expect(await slider.count()).toBe(0)
  expect(await lab().locator('code').textContent()).not.toContain('--zx-effect-glass-tint')
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await expect.poll(glassFilter).toContain('zx-glisse-backdrop-')
  expect(await slider.inputValue()).toBe('0.3')
  expect(await tint()).toEqual(defaultTint)
  await page.setViewportSize({ width: 390, height: 844 })
  await slider.press('ArrowRight')
  expect(await lab().locator('.effects-opacity .zx-slider__output').textContent()).toBe('35%')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await screenshot('glass-transparency-mobile')
})

test('the frost slider softens the backdrop independently of tint and refraction', async () => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await open()
  const slider = lab().getByRole('slider', { name: '玻璃磨砂（px）' })
  expect(await slider.count()).toBe(0)
  await sample().evaluate((node) => {
    const stage = node.parentElement!
    stage.style.background = 'repeating-linear-gradient(90deg, #111 0 12px, #eee 12px 24px)'
    stage.querySelector<SVGElement>('.effects-drawing')?.style.setProperty('display', 'none')
  })
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await lab().getByRole('slider', { name: '玻璃透明度' }).press('End')
  await expect.poll(glassFilter).toMatch(/blur\(1.5px\) url\(/)
  const filter = (await glassFilter()).replace(/blur\([^)]+\)/, '')
  const background = () => sample().evaluate((node) => getComputedStyle(node).backgroundColor)
  const initialTint = await background()
  const backdropContrast = async () => {
    const image = PNG.sync.read(await sample().screenshot())
    // Two periods of the bars well inside the card, to the right of its title.
    const x = Math.floor(image.width / 2)
    const y = Math.round(image.height / 4)
    const row = (y * image.width + x) * 4
    const reds = Array.from({ length: 48 }, (_, i) => image.data[row + i * 4]!)
    return Math.max(...reds) - Math.min(...reds)
  }
  await slider.press('Home')
  await expect.poll(glassFilter).toContain('blur(0px)')
  const sharp = await backdropContrast()
  await slider.press('End')
  await expect.poll(glassFilter).toContain('blur(16px)')
  expect((await glassFilter()).replace(/blur\([^)]+\)/, '')).toBe(filter)
  expect(await background()).toBe(initialTint)
  expect(sharp - (await backdropContrast())).toBeGreaterThan(50)
  await lab().getByRole('button', { name: '复制效果代码' }).click()
  const code = await page.evaluate(() => navigator.clipboard.readText())
  expect(code).toContain("'--zx-effect-glass-blur': '16px'")
  expect(code).toContain("'--zx-effect-glass-tint': '0%'")
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  expect(await slider.count()).toBe(0)
  expect(await lab().locator('code').textContent()).not.toContain('--zx-effect-glass-blur')
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  expect(await slider.inputValue()).toBe('1.5')
  await expect.poll(glassFilter).toMatch(/blur\(1.5px\) url\(/)
})

test('Glisse changes rendered backdrop pixels, not the content', async () => {
  await open()
  await sample().evaluate((node) => {
    // High-contrast bars behind the card make the bend measurable without
    // comparing font rasterization or relying on the demo artwork.
    const stage = node.parentElement!
    stage.style.background = 'repeating-linear-gradient(90deg, #111 0 12px, #eee 12px 24px)'
    stage.querySelector<SVGElement>('.effects-drawing')?.style.setProperty('display', 'none')
    node.style.setProperty('--zx-effect-glass-tint', '35%')
  })
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await expect.poll(glassFilter).toContain('zx-glisse-backdrop-')
  const refracted = PNG.sync.read(await sample().screenshot())
  await sample().evaluate((node) => node.setAttribute('data-glisse-refraction', 'off'))
  await expect.poll(glassFilter).not.toContain('zx-glisse-backdrop-')
  const flat = PNG.sync.read(await sample().screenshot())
  let changedRim = 0
  let changedCenter = 0
  for (let y = 8; y < flat.height - 8; y++) {
    for (let x = 8; x < flat.width - 8; x++) {
      const pixel = (y * flat.width + x) * 4
      if (Math.abs(refracted.data[pixel]! - flat.data[pixel]!) < 18) continue
      if (y < 30 || y > flat.height - 30 || x < 30 || x > flat.width - 30) changedRim++
      if (y > 64 && y < flat.height - 64 && x > 64 && x < flat.width - 64) changedCenter++
    }
  }
  expect(changedRim).toBeGreaterThan(80)
  expect(changedCenter).toBeLessThan(10)
})

test('tabs and a portalled popover keep their keyboard behavior and follow live local tint', async () => {
  await open()
  const stage = lab().locator('.effects-stage')
  const token = (name: string, color: string) =>
    stage.evaluate((node, [key, value]) => node.style.setProperty(key, value), [name, color])
  const background = (node: Element) => getComputedStyle(node).backgroundColor
  await token('--zx-accent', '#d81b60')
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await lab().getByRole('slider', { name: '玻璃磨砂（px）' }).press('ArrowRight')
  const tabs = lab().getByRole('tablist', { name: '玻璃标签页' })
  await expect.poll(() => tabs.getAttribute('data-zx-glass-renderer')).toBe('glisse')
  await tabs.getByRole('tab', { name: '概览' }).focus()
  await page.keyboard.press('ArrowRight')
  const review = tabs.getByRole('tab', { name: '评审' })
  await expect.poll(() => review.getAttribute('aria-selected')).toBe('true')
  const trigger = lab().getByRole('button', { name: '评审详情' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: '下一轮评审' })
  const popover = page.locator('.zx-popover[data-zx-glass-renderer="glisse"]')
  await dialog.waitFor()
  await popover.waitFor()
  expect(await stage.locator('.zx-popover').count()).toBe(0)
  const initial = await popover.evaluate(background)
  expect(await tabs.evaluate(background)).toBe(initial)
  expect(await popover.evaluate((node) => getComputedStyle(node).backdropFilter)).toContain(
    'blur(2px)',
  )
  await token('--zx-accent', '#2460df')
  await expect.poll(() => popover.evaluate(background)).not.toBe(initial)
  expect(await popover.evaluate(background)).toBe(await tabs.evaluate(background))
  const themed = await popover.evaluate(background)
  await token('--zx-effect-glass-color', '#007a54')
  await expect.poll(() => popover.evaluate(background)).not.toBe(themed)
  expect(await popover.evaluate(background)).toBe(await tabs.evaluate(background))
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await expect.poll(() => trigger.evaluate((node) => node === document.activeElement)).toBe(true)
})

test('Glisse renders and releases the optic for an explicitly marked backdrop', async () => {
  await open()
  await sample().evaluate((node) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 240
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    canvas.setAttribute('data-glisse-backdrop', '')
    canvas.setAttribute('aria-hidden', 'true')
    const pen = canvas.getContext('2d')!
    for (let x = 0; x < 240; x += 12) {
      pen.fillStyle = x % 24 ? '#344a89' : '#c8d4fd'
      pen.fillRect(x, 0, 12, 240)
    }
    node.before(canvas)
  })
  const backdrop = lab().locator('[data-glisse-backdrop]')
  const markedOptic = async () =>
    (await sample().locator('.lg-drawn').count()) > 0 ||
    (await backdrop.evaluate((node) => getComputedStyle(node).filter.includes('url(')))
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await expect.poll(markedOptic, { timeout: 7000 }).toBe(true)
  await lab().getByRole('button', { name: '添加素材' }).click()
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  await lab().getByRole('button', { name: '恢复无效果' }).click()
  await expect.poll(markedOptic).toBe(false)
})

test('failed Glisse initialization keeps an opaque usable surface and buttons keep native states', async () => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind: string, ...args: unknown[]) {
      if (kind === '2d') {
        document.documentElement.setAttribute('data-glisse-failed', '')
        throw new Error('Canvas disabled by fixture')
      }
      return Reflect.apply(context, this, [kind, ...args])
    }
  })
  await open('Button')
  await lab('Button').getByRole('checkbox', { name: '液态玻璃' }).check()
  await page.locator('html[data-glisse-failed]').waitFor({ state: 'attached' })
  expect(await glassFilter()).toBe('none')
  await expect
    .poll(() =>
      sample().evaluate((node) => {
        const style = getComputedStyle(node)
        const ink = document.createElement('span')
        ink.style.color = style.getPropertyValue('--zx-surface-raised')
        node.append(ink)
        const expected = getComputedStyle(ink).color
        ink.remove()
        return style.backgroundColor === expected
      }),
    )
    .toBe(true)
  const button = lab('Button').getByRole('button', { name: '添加素材', exact: true })
  expect(await button.evaluate((node) => node.tagName)).toBe('BUTTON')
  await button.click()
  expect(await lab('Button').locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  await lab('Button').getByRole('checkbox', { name: '禁用按钮' }).check()
  expect(await button.isDisabled()).toBe(true)
  await lab('Button').getByRole('checkbox', { name: '禁用按钮' }).uncheck()
  await lab('Button').getByRole('checkbox', { name: '加载中' }).check()
  expect(await button.getAttribute('aria-busy')).toBe('true')
  expect(await button.isDisabled()).toBe(true)
})

test('renders real transparent GPU shadow pixels, stays idle and releases devices on toggle, loss and unmount', async () => {
  await page.addInitScript(() => {
    const gpu = navigator.gpu
    const stats: ShadowStats = {
      requests: 0,
      devices: 0,
      pipelines: 0,
      compiled: 0,
      destroyed: 0,
      submits: 0,
      adapter: '',
    }
    Object.assign(window, { shadowStats: stats })
    const request = gpu.requestAdapter.bind(gpu)
    gpu.requestAdapter = async (options) => {
      stats.requests++
      const adapter = await request(options)
      stats.adapter = adapter?.info.architecture ?? 'unavailable'
      if (!adapter) return null
      const create = adapter.requestDevice.bind(adapter)
      adapter.requestDevice = async (descriptor) => {
        const device = await create(descriptor)
        stats.devices++
        const compile = device.createRenderPipelineAsync.bind(device)
        device.createRenderPipelineAsync = async (descriptor) => {
          stats.pipelines++
          const pipeline = await compile(descriptor)
          stats.compiled++
          return pipeline
        }
        let destroying = false
        void device.lost.then((info) => {
          // Chromium can also report an unrequested native loss as "destroyed".
          // Only teardown initiated through this device's wrapper is expected.
          if (!destroying) {
            Object.assign(window, { shadowDeviceLoss: `${info.reason}: ${info.message}` })
          }
        })
        const destroy = device.destroy.bind(device)
        device.destroy = () => {
          destroying = true
          stats.destroyed++
          destroy()
        }
        const submit = device.queue.submit.bind(device.queue)
        device.queue.submit = (commands) => {
          stats.submits++
          submit(commands)
        }
        Object.assign(window, {
          // Bypass the teardown wrapper to simulate an unrequested native loss,
          // including Chromium's "destroyed" loss on failed canvas presentation.
          loseShadowDevice: () => {
            stats.destroyed++
            destroy()
          },
        })
        return device
      }
      return adapter
    }
  })
  await open()
  await sample().scrollIntoViewIfNeeded()
  const stage = page.locator('.effects-stage')
  const before = PNG.sync.read(await stage.screenshot({ animations: 'disabled' }))
  await lab().getByRole('checkbox', { name: 'GPU 阴影' }).check()
  await waitForGpuShadow()
  const adapter = await page.evaluate(
    () => (window as unknown as { shadowStats: { adapter: string } }).shadowStats.adapter,
  )
  console.log(`GPU shadow adapter: ${adapter}`)
  if (softwareGpu) expect(adapter).toBe('swiftshader')
  // Read compositor pixels, not drawImage(canvas) after WebGPU's swapchain has
  // already presented and discarded its current texture. Finish CSS transitions
  // in both captures so theme/surface animation cannot change the control pixels.
  const after = PNG.sync.read(await stage.screenshot({ animations: 'disabled' }))
  const bounds = await sample().boundingBox()
  const origin = await stage.boundingBox()
  const x = Math.round(bounds!.x - origin!.x + bounds!.width / 2)
  const y = Math.round(bounds!.y - origin!.y + bounds!.height + 8)
  const rgb = (image: PNG, left: number, top: number) => {
    const offset = (top * image.width + left) * 4
    return [...image.data.subarray(offset, offset + 3)]
  }
  expect(rgb(after, x, y)[0]).toBeLessThan(rgb(before, x, y)[0])
  // Use the solid stage edge outside the canvas, not its antialiased rounded
  // corner: SwiftShader can round that partially covered pixel differently.
  const edgeY = Math.round(before.height / 2)
  expect(rgb(after, 4, edgeY)).toEqual(rgb(before, 4, edgeY))
  const innerX = Math.round(bounds!.x - origin!.x + 12)
  const innerY = Math.round(bounds!.y - origin!.y + 12)
  expect(rgb(after, innerX, innerY)).toEqual(rgb(before, innerX, innerY))
  await screenshot('effects-gpu-light')
  const idle = await page.evaluate(async () => {
    const stats = (window as unknown as { shadowStats: { submits: number } }).shadowStats
    await new Promise(requestAnimationFrame)
    const before = stats.submits
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return stats.submits === before
  })
  expect(idle).toBe(true)
  // Controls and preview no longer fit together: every toggle must bring the
  // paused, offscreen renderer back into view before waiting for its first frame.
  await page.setViewportSize({ width: 390, height: 844 })
  for (let index = 0; index < 2; index++) {
    await lab().getByRole('checkbox', { name: 'GPU 阴影' }).uncheck()
    expect(await sample().locator('canvas').count()).toBe(0)
    await lab().getByRole('checkbox', { name: 'GPU 阴影' }).check()
    await waitForGpuShadow()
  }
  await page.setViewportSize({ width: 1440, height: 1100 })
  await page.evaluate(() =>
    (window as unknown as { loseShadowDevice: () => void }).loseShadowDevice(),
  )
  await expect.poll(renderer).toBe(null)
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { shadowDeviceLoss?: string }).shadowDeviceLoss),
    )
    .toContain('destroyed:')
  expect(await sample().evaluate((node) => getComputedStyle(node).boxShadow)).not.toBe('none')
  await page
    .locator('.directory-groups')
    .getByRole('button', { name: 'Surface', exact: true })
    .click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const stats = (
          window as unknown as { shadowStats: { requests: number; destroyed: number } }
        ).shadowStats
        return stats.requests === stats.destroyed
      }),
    )
    .toBe(true)
}, 120_000)

test('falls back without WebGPU and cancels a pending adapter request without leaking a device', async () => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  await open()
  await lab().getByRole('checkbox', { name: 'GPU 阴影' }).check()
  expect(await renderer()).toBe(null)
  expect(await sample().evaluate((node) => getComputedStyle(node).boxShadow)).not.toBe('none')
  await lab().getByRole('button', { name: '添加素材', exact: true }).click()
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 1 份素材')

  // A new context restores the native GPU; initialization finishes after opt-out.
  const pending = await browser.newPage({ baseURL: app.url })
  try {
    await pending.addInitScript(() => {
      const gpu = navigator.gpu
      const original = gpu.requestAdapter.bind(gpu)
      gpu.requestAdapter = async (options) => {
        await new Promise<void>((resolve) => Object.assign(window, { resumeShadow: resolve }))
        const adapter = await original(options)
        if (!adapter) return null
        const create = adapter.requestDevice.bind(adapter)
        adapter.requestDevice = async (descriptor) => {
          const device = await create(descriptor)
          const destroy = device.destroy.bind(device)
          device.destroy = () => {
            Object.assign(window, { shadowReleased: true })
            destroy()
          }
          return device
        }
        return adapter
      }
    })
    await pending.goto('/?component=Card')
    const checkbox = pending.getByRole('checkbox', { name: 'GPU 阴影' })
    await checkbox.check()
    await pending.waitForFunction(() => 'resumeShadow' in window)
    await checkbox.uncheck()
    await pending.evaluate(() => (window as unknown as { resumeShadow: () => void }).resumeShadow())
    await pending.waitForFunction(() => 'shadowReleased' in window)
    expect(await pending.getByTestId('effect-sample').locator('canvas').count()).toBe(0)
  } finally {
    await pending.context().close()
  }
})

test('tilts with a mouse, resets on leave/cancel, and disables movement for keyboard, touch and reduced motion', async () => {
  await open()
  await lab().getByRole('checkbox', { name: '指针倾斜' }).check()
  const card = sample()
  await card.hover({ position: { x: 32, y: 40 } })
  await expect.poll(() => card.getAttribute('data-zx-tilting')).toBe('')
  expect(
    await card.evaluate((node) => node.style.getPropertyValue('--zx-effect-rotate-y')),
  ).not.toBe('0deg')
  await screenshot('effects-tilt')
  await card.dispatchEvent('pointercancel')
  expect(await card.getAttribute('data-zx-tilting')).toBe(null)
  await card.hover({ position: { x: 40, y: 48 } })
  await page.mouse.move(0, 0)
  // Browser input/media commands can return before the renderer delivers their
  // events. Observe the reset, just as the initial tilt waits for its rAF update.
  await expect.poll(() => card.getAttribute('data-zx-tilting')).toBe(null)
  const action = lab().getByRole('button', { name: '添加素材', exact: true })
  await action.focus()
  await page.keyboard.press('Enter')
  expect(await lab().locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  await expect.poll(() => card.getAttribute('data-zx-tilting')).toBe(null)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await card.hover({ position: { x: 32, y: 40 } })
  await expect.poll(() => card.evaluate((node) => getComputedStyle(node).transform)).toBe('none')
  await expect.poll(() => card.getAttribute('data-zx-tilting')).toBe(null)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await card.dispatchEvent('pointermove', { pointerType: 'touch', clientX: 100, clientY: 100 })
  expect(await card.getAttribute('data-zx-tilting')).toBe(null)
})

test('keeps backlight local to dark scopes across all styles and glass maps correct after resize', async () => {
  await open()
  await lab().getByRole('checkbox', { name: '深色背光' }).check()
  await lab().getByRole('checkbox', { name: '液态玻璃' }).check()
  await expect.poll(glassFilter).toContain('zx-glisse-backdrop-')
  for (const style of [
    'clean',
    'endfield',
    'hepo',
    'hepo-interior',
    'minimal',
    'soft',
    'brutalist',
  ]) {
    for (const mode of ['light', 'dark']) {
      await page.locator('.effects-stage').evaluate(
        (node, values) => {
          node.setAttribute('data-zx-style', values.style)
          node.setAttribute('data-zx-color-mode', values.mode)
        },
        { style, mode },
      )
      expect(
        await sample()
          .locator('.zx-effect-backlight')
          .evaluate((node) => getComputedStyle(node).opacity),
      ).toBe(mode === 'light' ? '0' : '0.85')
      expect(await lab().getByRole('button', { name: '添加素材', exact: true }).isEnabled()).toBe(
        true,
      )
    }
  }
  // A nested style boundary resets the dark-only token, even under a dark parent.
  await sample().evaluate((node) => node.setAttribute('data-zx-style', 'minimal'))
  expect(
    await sample()
      .locator('.zx-effect-backlight')
      .evaluate((node) => getComputedStyle(node).opacity),
  ).toBe('0')
  await sample().evaluate((node) => node.removeAttribute('data-zx-style'))
  await page
    .locator('.effects-stage')
    .evaluate((node) => node.setAttribute('data-zx-style', 'hepo'))
  await screenshot('effects-backlight-glass-dark')
  const original = await glassFilter()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(glassFilter).toMatch(/zx-glisse-backdrop-/)
  await expect.poll(glassFilter).not.toBe(original)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await screenshot('effects-mobile')
  await page.setViewportSize({ width: 720, height: 550 })
  await page.evaluate(() => {
    document.documentElement.style.zoom = '2'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await screenshot('effects-zoom-200')
  await page.emulateMedia({ forcedColors: 'active' })
  await expect.poll(glassFilter).toBe('none')
  await expect.poll(() => sample().getAttribute('data-zx-glass-renderer')).toBe(null)
})

test('dark outline buttons keep a cool face and cast warm light below the lower edge', async () => {
  await open('Button')
  await lab('Button').getByRole('checkbox', { name: '深色背光' }).check()
  const light = sample().locator('.zx-effect-backlight')
  expect(await light.evaluate((node) => getComputedStyle(node).opacity)).toBe('0')
  await chooseDemoSelect(page, '效果样本明暗', 'dark')

  const stage = page.locator('.effects-stage')
  const image = PNG.sync.read(await stage.screenshot({ animations: 'disabled' }))
  const bounds = await sample().boundingBox()
  const origin = await stage.boundingBox()
  const x = Math.round(bounds!.x - origin!.x + bounds!.width / 2)
  const top = Math.round(bounds!.y - origin!.y)
  const bottom = top + bounds!.height
  // Sample above the label and outside the button, away from antialiased edges.
  const warmth = (y: number) => {
    const offset = (y * image.width + x) * 4
    return image.data[offset]! - image.data[offset + 2]!
  }
  expect(warmth(top + 8)).toBeLessThan(-15)
  expect(warmth(bottom + 4)).toBeGreaterThan(30)
  expect(warmth(bottom + 4)).toBeGreaterThan(warmth(bottom + 20))
})

test('glass buttons retain native focus, disabled/loading and clipboard behavior', async () => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await open('Button')
  const region = lab('Button')
  expect(await region.getByRole('checkbox', { name: '指针倾斜' }).count()).toBe(0)
  await region.getByRole('checkbox', { name: '液态玻璃' }).check()
  await region.getByRole('checkbox', { name: '深色背光' }).check()
  await chooseDemoSelect(page, '效果样本明暗', 'dark')
  await sample().focus()
  await page.keyboard.press('Space')
  expect(await region.locator('.effects-result').textContent()).toBe('已添加 1 份素材')
  expect(await sample().evaluate((node) => node.tagName)).toBe('BUTTON')
  await region.getByRole('checkbox', { name: '禁用按钮' }).check()
  expect(await sample().isDisabled()).toBe(true)
  expect(
    await sample()
      .locator('.zx-effect-backlight')
      .evaluate((node) => getComputedStyle(node).display),
  ).toBe('none')
  await region.getByRole('checkbox', { name: '禁用按钮' }).uncheck()
  await region.getByRole('checkbox', { name: '加载中' }).check()
  expect(await sample().isDisabled()).toBe(true)
  expect(await sample().getAttribute('aria-busy')).toBe('true')
  await region.getByRole('button', { name: '复制效果代码' }).click()
  const code = await page.evaluate(() => navigator.clipboard.readText())
  expect(code).toContain('backlight: true')
  expect(code).toContain('glass: true')
  expect(code).toContain(' loading')
  expect(code).not.toContain('tilt:')
})
