<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
  Disclosure,
  Modal,
  Pagination,
  ProgressBar,
  Surface,
  Switch,
  Tabs,
  TextField,
} from '@ui-kit/components'

defineProps<{ renderer: string }>()
const tabs = [
  { id: 'project', label: '项目设置' },
  { id: 'archived', label: '归档', disabled: true },
  { id: 'delivery', label: '交付记录' },
]
const project = ref('鹤坡档案')
const notification = ref<readonly string[]>(['review'])
const dark = ref(false)
const endfield = ref(false)
const pending = ref(false)
const saved = ref('')
const page = ref(1)
const mode = computed(() => (dark.value ? 'dark' : 'light'))
</script>

<template>
  <main
    class="workbench"
    :data-zx-style="endfield ? 'endfield' : 'hepo'"
    :data-zx-color-mode="mode"
    :data-renderer="renderer"
  >
    <div class="workbench__content">
      <header class="workbench__header">
        <div>
          <p class="workbench__edition">紫霄组件库 · Vue {{ renderer }}</p>
          <h1>项目交付工作台</h1>
          <p class="workbench__description">用同一组组件编辑项目、核对交付进度和浏览归档</p>
        </div>
        <div class="workbench__controls">
          <Switch v-model="endfield">Endfield 风格</Switch>
          <Switch v-model="dark">深色</Switch>
        </div>
      </header>

      <div class="workbench__grid">
        <Card class="workbench__panel" aria-label="项目">
          <Tabs label="项目视图" :items="tabs">
            <template #project>
              <form class="workbench__stack" @submit.prevent="saved = project">
                <TextField
                  v-model="project"
                  name="project"
                  label="项目名称"
                  required
                  description="显示在交付清单中"
                />
                <CheckboxGroup
                  v-model="notification"
                  name="notifications"
                  label="通知方式"
                  orientation="horizontal"
                >
                  <Checkbox value="review">评审更新</Checkbox>
                  <Checkbox value="delivery">交付更新</Checkbox>
                </CheckboxGroup>
                <div class="workbench__controls">
                  <Button type="submit" :loading="pending">保存项目</Button>
                  <Modal
                    trigger="预览摘要"
                    title="项目摘要"
                    description="这些信息会随交付清单一同归档"
                  >
                    <template #default="{ close }">
                      <p>{{ project }} · 已完成 3 项检查</p>
                      <Button variant="outline" @click="close">返回编辑</Button>
                    </template>
                  </Modal>
                </div>
                <Alert v-if="saved" :title="`已保存：${saved}`" />
              </form>
            </template>
            <template #delivery>
              <div class="workbench__stack">
                <p>第 {{ page }} 页 · 设计交付记录</p>
                <Pagination v-model="page" :total-pages="12" />
              </div>
            </template>
          </Tabs>
        </Card>
        <Surface class="workbench__panel workbench__stack" variant="tonal" aria-label="交付检查">
          <div class="workbench__owner">
            <Avatar name="林 游" />
            <div>
              <h2>交付检查</h2>
              <p>负责人：林游</p>
            </div>
            <Badge>评审中</Badge>
          </div>
          <ProgressBar label="交付进度" :value="3" :max-value="4" />
          <Disclosure title="归档清单">
            <p>组件规格、主题配置和回归截图</p>
          </Disclosure>
          <Switch v-model="pending">模拟保存中</Switch>
        </Surface>
      </div>
    </div>
  </main>
</template>
