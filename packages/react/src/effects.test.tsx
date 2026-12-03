import { expect, test } from '@lightning-js/lightning'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, Card, Surface, Tabs, Toolbar } from './index'

test('effects are entirely opt-in, including an empty or false configuration', () => {
  for (const element of [
    <Button key="button">保存</Button>,
    <Card key="card">项目</Card>,
    <Surface key="surface">内容</Surface>,
    <Card key="empty" effects={{}}>
      项目
    </Card>,
    <Button key="false" effects={{ glass: false, backlight: false }}>
      保存
    </Button>,
  ]) {
    const html = renderToStaticMarkup(element)
    expect(html).not.toContain('data-zx-effects')
    expect(html).not.toContain('zx-effect-')
    expect(html).not.toContain(' effects=')
    expect(html).not.toContain('<canvas')
  }
})

test('composes effects without replacing variants, native semantics or consumer content', () => {
  const html = renderToStaticMarkup(
    <Card
      variant="tonal"
      effects={{ shadow: 'gpu', tilt: true, backlight: true, glass: true }}
      id="project"
    >
      <Button type="submit" name="intent" value="save" effects={{ glass: true }} loading>
        保存素材
      </Button>
    </Card>,
  )
  for (const attribute of [
    'data-variant="tonal"',
    'data-zx-shadow="true"',
    'data-zx-tilt="true"',
    'data-zx-backlight="true"',
    'data-zx-glass="true"',
    'id="project"',
    'type="submit"',
    'name="intent"',
    'value="save"',
    'aria-busy="true"',
    'disabled=""',
  ])
    expect(html).toContain(attribute)
  expect(html).toContain('保存素材')
  expect(html).not.toContain('feDisplacementMap')
  expect(html).not.toContain('data-zx-glass-renderer')
  expect(html).not.toContain('tabindex')
  expect(html).not.toContain('role="button"')
  expect(html).not.toContain(' effects=')
})

test('toolbar and tab list opt in without client filters or replacing their accessible roles', () => {
  const html = renderToStaticMarkup(
    <>
      <Toolbar effects={{ glass: true }} aria-label="工具">
        <Button>添加</Button>
      </Toolbar>
      <Tabs
        effects={{ glass: true }}
        label="栏目"
        items={[{ id: 'summary', label: '摘要', content: '项目摘要' }]}
      />
    </>,
  )
  expect(html.match(/data-zx-glass="true"/g)).toHaveLength(2)
  expect(html).toContain('role="toolbar"')
  expect(html).toContain('role="tablist"')
  expect(html).not.toContain('data-zx-glass-renderer')
  expect(html).not.toContain(' effects=')
})
