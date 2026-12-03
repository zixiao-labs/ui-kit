# React v0.3.0 — Glisse 液态玻璃与底部 Sheet 修复

`@zixiao-labs/ui-kits-react@0.3.0` 将组件内置的玻璃效果和独立的 `LiquidGlassSurface` 统一为 Glisse 材质，并修复底部 `Sheet` 在窄屏、矮屏上的布局。React 和 React DOM 的 peer 要求仍是 `^19.0.0`。

## 一套玻璃材质，更多组件可选用

- 除 `Button`、`Card`、`Surface` 外，`Toolbar`、`Tabs` 的标签栏，以及 `Modal`、`AlertDialog`、`Drawer`、`Sheet`、`Popover`、`Dropdown`、`Tooltip`、`Select`、`ComboBox` 的浮层也支持 `effects={{ glass: true }}`。根入口同时导出 `GlassEffects` 类型。玻璃仍需显式启用，不改变组件语义。
- 着色默认跟随主题的 `--zx-accent` 和 `--zx-surface-raised`；可用 `--zx-effect-glass-color` 改色、用 `--zx-effect-glass-tint` 调节不透明度。`--zx-effect-glass-blur` 独立控制磨砂（默认 `1.5px`，设为 `0px` 可关闭模糊而保留折射）。
- 光学引擎在客户端按需加载。服务端渲染、加载失败，以及强制颜色、减少透明度或增强对比度模式下使用实色表面。Chromium 可折射实时页面；Safari 和 Firefox 对未标记的背景保留磨砂与亮边。可给同源或允许 CORS 的背景媒体加 `data-glisse-backdrop=""`，让 Glisse 尝试折射该背景。

## 底部 Sheet 更适合矮屏

`Sheet` 在桌面使用更紧凑的宽度，在窄屏贴底铺满。内容过高时，可在面板内滚动到底部操作；底部留白包含设备安全区。

## 升级

```sh
pnpm add @zixiao-labs/ui-kits-react@0.3.0
```

- 使用 `base.css` 或 `styles.css` 的应用无需调整 CSS 导入。按组件拆分样式且启用了玻璃时，请加载 `@zixiao-labs/ui-kits-react/css/glass.css`；`/css/effects.css` 仍用于阴影、倾斜和背光。
- `LiquidGlassSurface` 仍从 `/liquid-glass` 导入并搭配 `/liquid-glass.css`。此前仅为该组件安装的 `liquid-glass-react` 可以移除。`cornerRadius` 与 `displacementScale` 仍可使用，但后者的视觉效果由 Glisse 决定；设为 `0` 可关闭折射。如果自定义样式依赖旧版包装层或内部 `data-zx-liquid-glass` 属性，请改用组件自己的 `className` 钩子。

[React 接入说明](https://github.com/zixiao-labs/ui-kit/blob/react-v0.3.0/packages/react/README.md) · [Changelog](https://github.com/zixiao-labs/ui-kit/blob/react-v0.3.0/CHANGELOG.md) · [与 0.2.1 比较](https://github.com/zixiao-labs/ui-kit/compare/react-v0.2.1...react-v0.3.0)
