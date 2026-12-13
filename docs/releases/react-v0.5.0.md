# React v0.5.0 — 独立字体令牌

`@zixiao-labs/ui-kits-react@0.5.0` 在 `/theme` 入口新增 `createFontTokens()` 和 `FontOptions` 类型。需要自定义正文或标题字体时，可以只覆盖字体令牌，继续沿用所选风格的颜色、圆角和明暗模式。

```tsx
import { createFontTokens } from '@zixiao-labs/ui-kits-react/theme'

const fonts = createFontTokens({
  fontFamily: '"Project Sans", sans-serif',
  displayFontFamily: '"Project Serif", serif',
})

export function ProjectTitle() {
  return (
    <section data-zx-style="hepo" style={fonts}>
      <h1>项目档案</h1>
    </section>
  )
}
```

只提供 `fontFamily` 时标题沿用正文设置。字体文件仍由应用自行加载；现有 `createTheme()` 自定义字体的调用方式不变。

共享导航样式也修正了原生按钮的悬停、禁用和键盘焦点表现。分页当前页在悬停时保留选中背景，React 组件 API 不变。

## 升级

```sh
pnpm add @zixiao-labs/ui-kits-react@0.5.0
```

现有 CSS 导入无需调整；React 和 React DOM 的 peer 要求仍为 `^19.0.0`。本次 npm 发布只包含 React 包，Vue 和 Solid 仍为私有 workspace 包。

[React 接入说明](https://github.com/zixiao-labs/ui-kit/blob/react-v0.5.0/packages/react/README.md) · [与 0.4.0 比较](https://github.com/zixiao-labs/ui-kit/compare/react-v0.4.0...react-v0.5.0)
