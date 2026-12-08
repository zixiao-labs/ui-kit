# Changelog

本文件记录 npm 包 `@zixiao-labs/ui-kits-react` 的版本变更。

## 未发布

- `/theme` 新增 `createFontTokens`，只覆盖正文和标题字体，不改变原生风格的颜色与圆角。

## [0.3.0](docs/releases/react-v0.3.0.md)

### 新增

- `effects={{ glass: true }}` 扩展到 `Toolbar`、`Tabs` 的标签栏和 `Modal`、`AlertDialog`、`Drawer`、`Sheet`、`Popover`、`Dropdown`、`Tooltip`、`Select`、`ComboBox` 的浮层；根入口导出 `GlassEffects` 类型。
- 玻璃材质跟随当前主题，可分别调整着色、不透明度和背景模糊。

### 变更

- 组件的玻璃效果与 `LiquidGlassSurface` 统一使用按需加载的 Glisse，不再需要可选 peer 依赖 `liquid-glass-react`。
- 仅按组件导入 CSS 时，玻璃样式改从 `/css/glass.css` 加载；`base.css`、`styles.css` 和独立的 `/liquid-glass.css` 仍包含所需的玻璃样式。

### 修复

- 底部 `Sheet` 在桌面更紧凑；在窄屏贴底铺满，在矮屏内部滚动，并保留底部安全区。

## [0.2.1](docs/releases/react-v0.2.1.md)

- npm 包新增 React 接入、组件与风格文档，以及可选的新中式设计 Agent Skill；运行时和公开 API 不变。

## [0.2.0](docs/releases/react-v0.2.0.md)

- 新增九套配色预设、深色配色覆盖、正文和标题字体配置，以及可选的 Tailwind CSS v4 主题桥接。

## [0.1.1](https://github.com/zixiao-labs/ui-kit/releases/tag/react-v0.1.1)

- 验证 npm Trusted Publishing；无 API、样式或依赖变更。

## [0.1.0](https://github.com/zixiao-labs/ui-kit/releases/tag/react-v0.1.0)

- React 组件库首次公开发布，提供七套作用域风格、明暗主题及独立的主题、纹样和液态玻璃入口。
