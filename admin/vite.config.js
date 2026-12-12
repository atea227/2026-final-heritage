import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 配置:PC 管理端固定跑在 5180 端口(避开 5173 与移动端 5181)
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5180,   // 契约 02 §1:管理端端口 5180
    host: true    // 允许局域网访问,方便演示
  }
})
