<script setup lang="ts">
import { computed, inject, type Ref } from 'vue'
import PixelSprite from './PixelSprite.vue'

const props=defineProps<{kind:string, styleId?:string}>()
const current=inject<Ref<string>>('artStyle')!
// 混搭模式保留像素道具，地图、头像与战斗里的角色统一使用 Q 版。
const pixel=computed(()=>{
  const style=props.styleId ?? current.value
  return style==='pixel'||(style==='mix'&&!['H','s','g','X'].includes(props.kind))
})
</script>
<template>
  <PixelSprite v-if="pixel" :kind="kind"/>
  <svg v-else viewBox="0 0 100 100" class="sprite" aria-hidden="true">
    <use :href="'#art-'+(kind==='>'?'up':kind==='<'?'down':kind)" width="100" height="100"/>
  </svg>
</template>
