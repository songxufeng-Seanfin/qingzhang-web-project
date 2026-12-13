import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import 'element-plus/dist/index.css'
import './assets/styles.css'
import App from './App.vue'
import router from './router'

// 全局注册 Element Plus 及其图标，避免每个页面重复注册基础组件。
const app = createApp(App)
app.use(router).use(ElementPlus)
Object.entries(ElementPlusIconsVue).forEach(([name, component]) => {
  app.component(name, component)
})
app.mount('#app')
