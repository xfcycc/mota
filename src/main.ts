import { createApp } from 'vue'

// 旧档里的数字坐标只在原三层地图上有意义，两版使用各自的入口与存档空间。
if (new URLSearchParams(location.search).has('classic')) {
  Promise.all([import('./App.vue'), import('./style.css')]).then(([{ default: Classic }]) => {
    createApp(Classic).mount('#app')
  })
} else {
  import('./chapter/entry')
}
