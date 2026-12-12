import { createApp, createVaporApp } from 'vue'
import type { VaporComponent } from 'vue'
import Workbench from './Workbench.vue'
import '@zixiao-labs/ui-kits-vue/styles.css'
import './workbench.css'

if (import.meta.env.MODE === 'vapor') {
  // vue-tsc describes the SFC source as DefineComponent; Nasti compiles it to Vapor in this mode.
  createVaporApp(Workbench as unknown as VaporComponent, { renderer: 'Vapor' }).mount('#app')
} else {
  createApp(Workbench, { renderer: 'VDOM' }).mount('#app')
}
