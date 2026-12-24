<script setup lang="ts">
import { computed } from 'vue'
import Art from './Art.vue'
import { has, taken, type Run } from './model'

const props=defineProps<{scene:string;run:Run;speaker?:string}>()
// 与底图同坐标。只在墙面、柜台和景物上叠图，不占用玩家和居民的通行格。
function prop(kind:string,x:number,y:number,size=95) {
  return {kind,style:{gridColumn:x,gridRow:y,width:size+'%'}}
}
const pieces=computed(()=>{
  const g=props.run
  switch(props.scene) {
    case 'hall': return g.job===null?[prop('sage',2,8,105)]:[]
    case 'f1': {
      const square=[prop('sweets',77,27,218)]
      if (g.victory) square.push(prop('pupilFree',78,28,165))
      else if (g.job===null) square.push(prop('pupil',78,28,165))
      else if (has(g,'letter') || has(g,'writ')) {
        square.push(prop('cordon',67,27,148),prop('prints',68,27,92),prop('case.target',69,21,138))
        if (!has(g,'writ')) square.push(prop('case.camera',69,22,98),prop('inspector',67,26,168))
      }
      return square
    }
    case 'home': return g.storyLog.includes('case.box')?[prop('case.box',6,6,66)]:[]
    case 'f2': return [prop('press',6,7,116)]
    case 'f4': return [prop('pipe',9,8)]
    case 'f5': return [prop('linen',4,8,112)]
    case 'f6': return [prop('books',4,7),prop('dummy',8,8)]
    case 'f7': return g.flags.power?[prop('case.record',8,5,70)]:[]
    case 'f8': return [prop('mirror',5,7),...(g.storyLog.includes('f8.C')?[prop('case.photo',7,4,77)]:[])]
    case 'f9': return [prop('names',6,7,106),...(g.storyLog.includes('echo') && !taken(g,'f9.H')?[prop('apparition',4,4,88)]:[])]
    case 'f10': return g.victory?[prop('remains',6,4,114)]:[]
    default: return []
  }
})
</script>

<template>
  <template v-if="scene==='f3'">
    <Art v-for="(post,i) in ['f3.p','f3.q']" :key="post" kind="beacons"
      class="caseDetail lamps" :class="{east:i,dim:taken(run,post)}"/>
  </template>
  <Art v-for="piece in pieces" :key="piece.kind" :kind="piece.kind" :style="piece.style"
    :frame="piece.kind===speaker && (speaker==='sage'||speaker==='inspector')?2:0" class="caseDetail"/>
</template>

<style scoped>
.caseDetail { place-self:end center;filter:drop-shadow(0 2px 2px #28131e99);pointer-events:none }
.lamps { grid-area:4 / 7;width:100%;clip-path:inset(0 50% 0 0) }
.lamps.east { clip-path:inset(0 0 0 50%) }
.lamps.dim { filter:brightness(.36) saturate(.15) }
.caseDetail.a-prints { opacity:.7 }
.caseDetail.a-sage { translate:30% 0 }
.caseDetail.a-inspector { translate:0 -12% }
.caseDetail.a-sweets { translate:-5% 0 }
.caseDetail.a-pupil,.caseDetail.a-pupilFree { translate:14% -35% }
</style>
