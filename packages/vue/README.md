# Zixiao Laboratories UI Kits · Vue

同一份 Vue 单文件组件编译为两个 ESM 入口。组件不依赖 React、Solid 或 VDOM/Vapor 互操作插件。

| 运行方式   | 组件入口                         | 应用入口                                     |
| ---------- | -------------------------------- | -------------------------------------------- |
| VDOM       | `@zixiao-labs/ui-kits-vue`       | `createApp`                                  |
| 原生 Vapor | `@zixiao-labs/ui-kits-vue/vapor` | `createVaporApp`，应用 SFC 也需用 Vapor 编译 |

当前两个入口均以 `vue@3.6.0-rc.18` 验证。Vapor 应用需要同版本的 Vue SFC 编译器，使用 `<script setup vapor>` 或构建工具的 Vapor 模式。库入口已经编译，消费者无需再编译本包源码。VDOM 支持 Node SSR 渲染；Vapor SSR、Vue 3.5 和模式混用未纳入支持范围。本包为私有 workspace 包，未发布到 npm。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button, TextField } from '@zixiao-labs/ui-kits-vue'
import '@zixiao-labs/ui-kits-vue/styles.css'

const project = ref('鹤坡档案')
</script>

<template>
  <div data-zx-style="hepo" data-zx-color-mode="light">
    <TextField v-model="project" name="project" label="项目名称" />
    <Button variant="outline">预览项目</Button>
  </div>
</template>
```

Vapor 下将组件 import 改为 `/vapor`，CSS 和 `/theme` 不变。七套风格与运行时主题生成共用 React / Solid 的源文件；可以按需加载 `/base.css`、`/themes/*.css` 或 Tailwind v4 的 `/tailwind.css`。若只按组件族加载 `/css/*.css`，为原生焦点和 `<dialog>` 一并加载 `/css/vue.css`。

## 组件范围

- 操作与展示：`Button`、`Surface`、`Card`、`Badge`、`Avatar`、`Alert`、`ProgressBar`。
- 表单：`TextField`（含多行）、`Checkbox`、`CheckboxGroup`、`Switch`。交互值通过 `v-model` 或默认值管理；`TextField` 的透传属性落到输入元素上。
- 导航与浮层：`Tabs`（按条目 ID 提供命名插槽）、`Disclosure`、`Pagination`、`Modal`（原生 `<dialog>`，可用 `trigger` 文案或带 `open()` 的 `#trigger` 插槽）。

这是首批组件，不等同于 React 的完整目录；集合选择器、日期 / 颜色组件和可选 GPU / 玻璃效果尚未迁移。

```sh
pnpm dev:vue
pnpm dev:vue:vapor
pnpm build:vue
pnpm exec lightning run --config lightning.e2e.config.ts tests/vue.e2e.test.ts
pnpm test:package
```

Vue 工作台的生产产物位于 `apps/vue-demo/dist/vdom` 和 `apps/vue-demo/dist/vapor`。
