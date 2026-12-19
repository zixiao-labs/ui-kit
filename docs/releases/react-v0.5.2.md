# React v0.5.2 — 按钮深色背光

`@zixiao-labs/ui-kits-react@0.5.2` 优化了 `Button` 的可选深色背光。上沿保留细窄的暖光，下沿的光晕向两端淡出，悬停时略亮，按下时收弱。

开启 `effects={{ backlight: true }}` 后，非玻璃的 `outline` 按钮会在深色主题下叠加冷蓝底色。玻璃与其他按钮变体保留原有材质。浅色主题和未启用背光的按钮外观不变，无需修改现有调用。

```sh
pnpm add @zixiao-labs/ui-kits-react@0.5.2
```

[优化前后对比](https://github.com/zixiao-labs/ui-kit/blob/react-v0.5.2/docs/screenshots/button-backlight.png) · [背光配置](https://github.com/zixiao-labs/ui-kit/blob/react-v0.5.2/docs/effects-review.md#背光) · [与 0.5.1 比较](https://github.com/zixiao-labs/ui-kit/compare/react-v0.5.1...react-v0.5.2)
