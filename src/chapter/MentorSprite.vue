<script setup lang="ts">
import { ref, watch } from 'vue'
import Art from './Art.vue'

const props=defineProps<{kind:string;pose:number}>()
const emit=defineEmits<{done:[]}>()
const frame=ref(0)
type Sequence=[frame:number,ms:number][]
// 每行十二帧。脚步对应居民走一格的 640 毫秒，位置和方向由地图控制。
const walk:Sequence=[[11,65],[1,145],[11,110],[5,155],[11,165]]
const greet:Sequence=[[8,110],[0,80],[2,690],[4,90],[0,130]]
const turn:Sequence=[[11,90],[10,135],[9,180]]
const demos:Record<string,Sequence>={
  master0:[[0,160],[6,250],[3,110],[7,155],[3,90],[7,330],[0,170],[2,520]],
  master1:[[0,140],[6,380],[3,210],[7,290],[3,210],[7,310],[6,130],[2,440]],
  master2:[[2,200],[6,270],[3,230],[6,110],[3,220],[7,610],[2,310]],
  master3:[[0,200],[4,140],[6,420],[3,135],[7,400],[0,180],[2,470]],
}

// 只有动作期间需要计时。关面板、切换目标和重播都会撤掉上一次的计时器。
watch(()=>[props.kind,props.pose] as const,([kind,pose],_,cleanup)=>{
  const demo=pose===3
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
  const steps:Sequence=quiet ? [[pose,950]] :
    demo?demos[kind]:pose===1?walk:pose===2?greet:pose===9?turn:[]
  if (!steps.length || (quiet && !demo)) { frame.value=pose;return }
  let timer:number
  function show(i:number) {
    if (i===steps.length) {
      frame.value=pose===9?9:0
      if (demo) emit('done')
      return
    }
    const [next,duration]=steps[i]
    frame.value=next
    timer=window.setTimeout(()=>show(i+1),duration)
  }
  show(0)
  cleanup(()=>window.clearTimeout(timer))
},{immediate:true})
</script>
<template>
  <Art :kind="kind" :frame="frame" :class="{rest:pose===0}"/>
</template>
<style scoped>
@media (prefers-reduced-motion:no-preference) {
  .rest :deep(.pixelSprite) { animation:mentorBlink 5.8s step-end infinite }
  .a-master1 :deep(.pixelSprite) { animation-delay:-1.6s }
  .a-master2 :deep(.pixelSprite) { animation-delay:-3.1s }
  .a-master3 :deep(.pixelSprite) { animation-delay:-4.2s }
}
@keyframes mentorBlink {
  0%,82%,100% { background-position-x:0 }
  80% { background-position-x:calc(400% / 11) }
}
</style>
