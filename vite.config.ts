import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import uploaded from './oss-assets.json'

const cdn = 'https://pic.caiguoyu.cn/mota/'
// 音频需要跨域读取，直接使用 OSS 的响应头，避免 CDN 缓存缺少 CORS 的响应。
const audio = 'https://cgypic.oss-cn-shanghai.aliyuncs.com/mota/'
const remote = new Set(uploaded.map(name => 'assets/' + name))

export default defineConfig({
  plugins: [vue(), {
    name: 'oss-assets',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      for (const file of remote) delete bundle[file]
    },
  }],
  experimental: {
    // 只替换已上传的内容哈希，新增或修改的素材仍由 Vite 打包。
    renderBuiltUrl(file) {
      if (remote.has(file)) {
        const base = /\.(mp3|wav)$/.test(file) ? audio : cdn
        return base + file.slice('assets/'.length)
      }
    },
  },
  build: {
    assetsInlineLimit: file => /\.(webp|png|svg)$/.test(file) ? false : undefined,
    rollupOptions: { input: { main:'index.html', battle:'battle.html' } },
  },
})
