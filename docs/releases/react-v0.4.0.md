# React v0.4.0 — IDE 命令面板 Card

`@zixiao-labs/ui-kits-react@0.4.0` 为 `Card` 新增 `variant="command-palette"`，用于组合 IDE 风格的命令面板。现有 Card 变体、`Surface` 和 React / React DOM 的 `^19.0.0` peer 要求不变。

- 新变体提供搜索区、可滚动的命令列表和底部提示区的样式，沿用主题的明暗配色。原生按钮支持键盘焦点，可用 `Kbd` 标注应用已实现的快捷键。
- 根入口导出 `CardProps`。`Card` 仍只负责布局与外观；过滤、执行和快捷键由应用处理，需要浮层时可组合 `Modal`。

## 升级

```sh
pnpm add @zixiao-labs/ui-kits-react@0.4.0
```

使用 `base.css` 或 `styles.css` 的应用无需调整 CSS 导入；按组件族加载样式时，新变体位于 `@zixiao-labs/ui-kits-react/css/display.css`。

[命令面板用法](https://github.com/zixiao-labs/ui-kit/blob/react-v0.4.0/packages/react/docs/components.md#cardide-命令面板) · [与 0.3.0 比较](https://github.com/zixiao-labs/ui-kit/compare/react-v0.3.0...react-v0.4.0)
