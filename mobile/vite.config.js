import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// 移动端 H5 统一起在 5181 端口(见 docs/02-工程规范与端口约定.md §1 端口总表)
export default defineConfig({
  plugins: [
    uni(),
  ],
  server: {
    port: 5181,
    host: true,
  },
})
