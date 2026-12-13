# React v0.5.1 — 主题对比度与选中状态

`@zixiao-labs/ui-kits-react@0.5.1` 修正了浅色背景上难以辨认的细线、文字和控件边界。组件 Props、导入路径和 React 19 的 peer 依赖要求不变。

## 视觉修正

- Brutalist 保留酸黄绿操作填色，浅色模式下的链接、进度线与单选标记改用深墨色。输入框、开关和面板改用直角，单选框仍为圆形。
- Minimal 和 Soft 加强输入框边界与选中填色的区分，分别使用紧凑的小圆角和更圆润的轮廓。
- `Tabs` 的 tonal 选中项和 `Pagination` 的当前页增加边框，键盘焦点使用独立的内环。`Slider` 的未填充轨道与 `Spinner` 的底环不再与指示色混在一起。

## 升级

```sh
pnpm add @zixiao-labs/ui-kits-react@0.5.1
```

`createTheme()` 和 `themeToCSS()` 现在会显式生成 `--zx-indicator` 与 `--zx-selection-border`，避免直接用过亮或过暗的主色绘制小标记。使用静态导出的自定义主题时，重新导出 CSS 即可应用这项修正。如有手写覆盖，请确保覆盖规则仍然生效。

[七种风格](https://github.com/zixiao-labs/ui-kit/blob/react-v0.5.1/packages/react/docs/styles.md) · [与 0.5.0 比较](https://github.com/zixiao-labs/ui-kit/compare/react-v0.5.0...react-v0.5.1)
