# Zixiao Laboratories UI Kits · React

一套组件 API，共享语义与交互，多种视觉表达。基于 React 19 和 React Aria，支持作用域内独立的风格与明暗配色。

公开 npm 包的发布配置已就绪；是否可安装以 npm registry 中实际发布的版本为准。许可证为 MIT，版权署名 Zixiao Laboratories。Solid 版本暂不发布。

发布后安装：

```sh
pnpm add @zixiao-labs/ui-kits-react react@^19 react-dom@^19
```

## 文档与 Context7

- [完整接入](docs/usage.md)：安装、单主题与混用、明暗作用域、自定义配色、Tailwind v4 与排查。
- [组件用法](docs/components.md)：按钮、表单、浮层、可选传统底纹及增强。
- [七种风格](docs/styles.md)：Clean、Endfield、鹤坡、鹤坡·室内、Minimal、Soft、Brutalist 的明暗配色、字体、形状和适用场景。
- [Context7 文档索引](https://context7.com/zixiao-labs/ui-kit)，库 ID 为 `/zixiao-labs/ui-kit`。可询问「只加载鹤坡·室内 CSS 并在深色区域内打开 Modal」，或「`themePresets.hepoInterior` 与 `data-zx-style="hepo-interior"` 有什么区别」。索引随默认分支刷新；与所装版本不一致时，优先参照 npm 包内 `docs/` 和公开类型。

## Agent Skill：新中式设计指南

React 包附带 [`zixiao-new-chinese-design`](skills/zixiao-new-chinese-design/SKILL.md)，用于新中式页面设计与评审，涵盖鹤坡、鹤坡·室内、中文排版、配色及纹样，以及如何借用 Taste 的检查方法而不照搬其视觉模板。

[pnpm 12.11+](https://pnpm.io/agent-skills) 可发现直接依赖携带的 Skill。安装包含此指南的版本后，运行 `pnpm approve` 并按提示批准此包的 Skill，或在消费项目的 `pnpm-workspace.yaml` 中只允许这一个 Skill，再运行 `pnpm install`：

```yaml
skills:
  dirs:
    - .agents/skills
permissions:
  '@zixiao-labs/ui-kits-react':
    skills: [zixiao-new-chinese-design]
```

pnpm 12.18 默认以 Skill 名命名链接（同名冲突时加包名前缀）。没有 pnpm 自动链接也可以直接读取包内的 `skills/zixiao-new-chinese-design/`，或将整个目录复制到宿主支持的 Skill 目录。指南和[可选审稿脚本](skills/zixiao-new-chinese-design/references/react-ui.md#可选审稿脚本)不会被组件导入，安装和批准都不会执行审稿脚本。

安装后，在支持 Skill 的 Agent 中点名 `zixiao-new-chinese-design`，或直接给出新中式任务。最好同时说明页面用途、主任务、可用素材与需保留的品牌或布局；只是评审时，注明不要改代码。可直接参考[设计任务与审稿步骤](skills/zixiao-new-chinese-design/references/react-ui.md#怎样使用这份-skill)。

## 使用

```tsx
import { Button } from '@zixiao-labs/ui-kits-react'
import '@zixiao-labs/ui-kits-react/styles.css'

export function Example() {
  return (
    <div data-zx-style="clean" data-zx-color-mode="light">
      <Button variant="solid">创建项目</Button>
    </div>
  )
}
```

仅加载一种风格时，改为导入基础层与对应适配层：

```tsx
import '@zixiao-labs/ui-kits-react/base.css'
import '@zixiao-labs/ui-kits-react/themes/endfield.css'
```

随后在组件作用域设置 `data-zx-style="endfield"`，按需设置 `data-zx-color-mode="dark"`。可用风格包括 `clean`、`endfield`、`hepo`、`hepo-interior`、`minimal`、`soft`、`brutalist`。

动态品牌主题从独立入口加载：

```tsx
import { createTheme, themeToCSS } from '@zixiao-labs/ui-kits-react/theme'
```

### 配色、字体与 Tailwind CSS

`themePresets` 提供紫霄、松林、海岸、朱砂、鹤坡、鹤坡·室内，以及青岛蓬仙（`#47B79C` + `#8F1D22`）、霓衣云君（`#F3A694` + `#2E59A7`）、丹炉飞龙（朱砂 `#E94829` + 天水碧 `#5AA4AE`）。配色预设不改变组件的风格。

```tsx
import { createTheme, themePresets, zixiaoDarkColors } from '@zixiao-labs/ui-kits-react/theme'

const options = {
  ...themePresets.qingdaoPengxian,
  fontFamily: '"Noto Sans SC", sans-serif',
  displayFontFamily: '"Noto Serif SC", serif',
}
const tokens = createTheme(options, true)
// <div data-zx-style="clean" data-zx-color-mode="dark" style={tokens}>...</div>

// 可选的紫霄深色优化；浅色保持原品牌色，默认不启用。
createTheme({ ...themePresets.zixiao, darkColors: zixiaoDarkColors }, true)
// 深色填色 #422256 + #D7A547
```

正文字体会用于控件；只传 `fontFamily` 时标题跟随正文，均省略时保留风格默认值。字体栈限 512 字符，不接受 CSS 声明、`url()` 或 `var()`；字体文件需由应用自行加载。`themeToCSS(options)` 同时输出明暗 token 和字体，静态使用需加 `data-zx-theme="custom"`。

只换字体时，从 `/theme` 导入 `createFontTokens`，将 `createFontTokens({ fontFamily: '"Project Sans", sans-serif' })` 作为主题作用域的 `style`。它不生成配色和圆角；如需使用自己的字体文件，请在应用 CSS 中用 `@font-face` 声明同名字体。

Tailwind v4 用户可在**经过 Tailwind 编译**的应用 CSS 中导入可选桥接：

```css
@import 'tailwindcss';
@import '@zixiao-labs/ui-kits-react/tailwind.css';
@import '@zixiao-labs/ui-kits-react/base.css' layer(components);
@import '@zixiao-labs/ui-kits-react/themes/clean.css' layer(components);
```

使用 `bg-zx-surface text-zx-text font-zx rounded-zx`、`bg-zx-accent text-zx-on-accent` 等工具类，读取当前作用域的有效 token。用 `font-zx-display` 访问标题字体。预设、自定义和明暗模式都无需重新编译；组件 CSS 放在 `components` layer，让 utilities 可以覆盖组件样式，不要重复导入未分层的 CSS。桥接不加载预设或自动切换明暗，也不提供 v3 插件；普通组件使用者无需 Tailwind 依赖。

## 可选底纹与玻璃

```tsx
import { PatternBackground } from '@zixiao-labs/ui-kits-react/patterns'
import '@zixiao-labs/ui-kits-react/patterns.css'

;<PatternBackground pattern="hui" style={{ padding: 32 }}>
  <Button>查看档案</Button>
</PatternBackground>
```

`hui` / `yunlei` / `lei` 分别为从参考图片实际矢量描摹的回纹、云雷纹、雷纹；云雷纹保留完整纹带，回纹和雷纹连续平铺。不传 `pattern` 则不生成 SVG。用 `--zx-pattern-color` 和 `--zx-pattern-opacity` 调整颜色与强度（默认 0.12）。装饰不截获输入，不自动应用于主题。

组件的 `effects={{ glass: true }}` 使用同一套 [Glisse](https://github.com/0kzh/glisse) 材质，无需安装额外依赖。支持 `Button`、`Card`、`Surface`、`Toolbar`、`Tabs` 的标签栏，以及 `Modal` / `AlertDialog` / `Drawer` / `Sheet`、`Popover`、`Dropdown`、`Tooltip`、`Select` 和 `ComboBox` 的浮层。玻璃默认读取 `--zx-accent` 和 `--zx-surface-raised`；可用 `--zx-effect-glass-color`、`--zx-effect-glass-tint` 调整着色。`--zx-effect-glass-blur` 单独控制背景模糊，默认 `1.5px`，`0px` 关闭磨砂但保留折射。

自定义容器可使用独立入口：

```tsx
import { LiquidGlassSurface } from '@zixiao-labs/ui-kits-react/liquid-glass'
import '@zixiao-labs/ui-kits-react/liquid-glass.css'

;<LiquidGlassSurface cornerRadius={16} displacementScale={32}>
  <Button>查看档案</Button>
</LiquidGlassSurface>
```

Glisse 只在启用后初始化。SSR、加载失败、强制颜色或要求降低透明度 / 增强对比度时保留实色表面。只折射背景，不重挂载内容。Chromium 可折射实时页面；Safari / Firefox 对未标记的背景保留磨砂与亮边。可对同源或允许 CORS 的背景图、视频等元素使用 `data-glisse-backdrop=""`，让 Glisse 尝试渲染该背景；用 `data-glisse-refraction="off"` 只保留磨砂。

## Tree-shaking

- 用 ESM 命名导入；不要把整个组件命名空间做成动态注册表。
- `/theme`、`/patterns`、`/liquid-glass` 独立于根入口；组件与独立玻璃容器共用按需加载的 Glisse 引擎。
- 只加载 `base.css` + 一种主题，避免同时加载全量 `styles.css`。
- 普通 Button 可进一步只加载 `/css/foundation.css` + 主题；玻璃加载 `/css/glass.css`，阴影、倾斜与背光加载 `/css/effects.css`，组件过渡需要 `/css/motion.css`。其他组件族源样式也从 `/css/*.css` 导出，复杂组合建议使用基础全量层。
- CSS 显式导入是副作用，不会因组件未使用自动裁剪；保留包的 `sideEffects: ["**/*.css"]`。
- 省略 `effects` 不保证打包器移除 Glisse 或 GPU 后端的动态 chunk；动态分包节省首屏下载，不保证减小所有输出的总和。
- Nasti 3（或 2.9–2.10）/ Vite 8 在 `build.rolldownOptions` 配置 `treeshake: true`；Vite 5–7 对应 `build.rollupOptions`。保持生产压缩开启，不以开发预打包大小判断结果。

workspace 的 `docs/tree-shaking.md` 包含完整 Nasti / Vite 配置、延迟加载示例与生产验证步骤。

## 构建约定

- 只提供 ESM；组件和 `theme` 入口均附带 TypeScript 声明与 JS source map。
- 需要 React / React DOM 19；运行时依赖保持 external，CSS 需显式导入。
- GPU 阴影按需动态加载，默认使用组件不会申请 GPU。
- workspace 导出指向源码，`pnpm pack` 通过 `publishConfig.exports` 切换到 `dist`；不要使用 `npm pack` 或在源码目录直接 `npm publish`。CI 用 npm OIDC 发布已转换并通过消费验证的 `.tgz`。
- `pnpm build` 生成最新 CSS 并执行 tsdown，`prepack` 自动运行构建。
- 在 workspace 根目录执行 `pnpm test:package`，验证真实 tarball 的安装、导出、类型与 Node SSR。
- 维护者的 CI、首次建包、Trusted Publisher 绑定和版本标签步骤见仓库 `docs/publishing.md`。
