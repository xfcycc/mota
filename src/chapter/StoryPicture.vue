<script setup lang="ts">
import type { Still } from './caseArt'

defineProps<{picture:Still}>()
// 奇案共用一张两列三行的场景图。镜头内缩少许，缩小时也不露出相邻画面。
const crop=(i:number)=>[i%2*627+4,Math.floor(i/2)*418+4,619,409].join(' ')
</script>
<template>
  <svg v-if="picture.cell!==undefined" class="storyStill" viewBox="0 0 619 409" :aria-label="picture.name" role="img">
    <svg width="619" height="409" :viewBox="crop(picture.cell)" overflow="hidden">
      <image :href="picture.url" width="1254" height="1254"/>
    </svg>
  </svg>
  <img v-else class="storyStill" :src="picture.url" :alt="picture.name">
</template>
<style scoped>
svg { overflow:hidden;aspect-ratio:619/409 }
</style>
