import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 是项目开发服务器与打包工具；Vue 插件负责解析 .vue 单文件组件。
export default defineConfig({
  plugins: [vue()],
  server: { host: '0.0.0.0', port: 5173, open: true },
})
