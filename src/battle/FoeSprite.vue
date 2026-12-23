<script setup lang="ts">
import { computed } from 'vue'
import Art from '../chapter/Art.vue'
import type { FoeId } from '../chapter/content/enemies'

const props=defineProps<{kind:FoeId; frame:number; defeated:boolean}>()
const royal=computed(()=>['throne','shattered','last'].includes(props.kind))
// 怪物每种只占两帧，王座的三个阶段各有独立的四帧动作。
const sprite=computed(()=>{
  if (props.frame===4) return royal.value?3:0
  if (props.frame===2) return royal.value?2:1
  return props.frame===3?1:0
})
</script>
<template>
  <Art :kind="'foe.'+kind" :frame="sprite" class="enemySprite"
    :class="{defeated,royal,smallFoe:kind==='moss',flying:kind==='bat' || kind==='core'}"/>
</template>
<style scoped>
.enemySprite { transform-origin:50% 95%;transition:opacity .2s }
.royal { scale:1.28 }
.smallFoe { scale:.74 }
.flying { translate:0 -17% }
.defeated { opacity:.14 }
</style>
