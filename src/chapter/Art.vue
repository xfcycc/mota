<script setup lang="ts">
import { computed } from 'vue'
import { actionAtlas, artSheet } from './icons'

const props=withDefaults(defineProps<{kind:string; frame?:number}>(),{frame:0})
const tile=computed(()=>artSheet[props.kind])
const style=computed(()=>{
  const {index,cols,rows,sheet}=tile.value
  const n=index+(sheet==='wayfarers' ? props.frame%4 : props.frame)
  const row=Math.floor(n/cols), col=n%cols
  // 书脊相对网格向右偏移，按每排书的实际边界取景。
  if (sheet==='caseBooks') return {
    backgroundSize:'600% 400%',
    backgroundPosition:(col*256+24)*100/1280+'% '+row*100/3+'%',
    clipPath:'inset(3% 0 1% 2%)',
  }
  if (sheet==='actions') {
    const {size,cell,top,left}=actionAtlas
    return {backgroundSize:size*100/cell+'%',backgroundPosition:left[col]*100/(size-cell)+'% '+top[row]*100/(size-cell)+'%'}
  }
  const x=col*100/(cols-1)+'%'
  return {
    backgroundSize:cols*100+'% '+rows*100+'%',
    backgroundPosition:x+' '+row*100/(rows-1)+'%',
    // 居民每四格依次为站姿、迈步、个人动作、收脚。
    ...((sheet==='residents'||sheet.startsWith('folk')) && props.frame===1 ? {'--stride-x':x,'--plant-x':(index+3)%cols*100/(cols-1)+'%'}:{}),
  }
})
</script>

<template>
  <span :class="['art','a-'+kind]" aria-hidden="true">
    <i v-if="tile" class="pixelSprite" :class="['sheet-'+tile.sheet,{stride:frame>=4}]" :style="style"></i>
  </span>
</template>

<style>
.art { position:relative;display:inline-block;vertical-align:middle;flex:none;width:1.5em;aspect-ratio:1;pointer-events:none;user-select:none }
.pixelSprite { display:block;position:absolute;inset:0;background-repeat:no-repeat }
.sheet-camp { background-image:url('./art/camp-sprites.webp') }
.sheet-interface { background-image:url('./art/interface.webp') }
.sheet-mentors { background-image:url('./art/mentor-portraits.webp') }
.sheet-mentorMoves { background-image:url('./art/mentor-moves.webp');image-rendering:pixelated }
.sheet-residents { background-image:url('./art/residents.webp') }
.sheet-relics { background-image:url('./art/relics.webp') }
.sheet-talismans { background-image:url('./art/talismans.webp') }
.sheet-emblems { background-image:url('./art/emblems.webp') }
.sheet-affixes { background-image:url('./art/affixes.webp') }
.sheet-skills { background-image:url('./art/skills.webp') }
.sheet-electives { background-image:url('./art/guests/skills.png') }
.sheet-caseBooks { background-image:url('./art/guests/books.png') }
.sheet-visitors { background-image:url('./art/guests/visitors.png') }
.sheet-festivalCast { background-image:url('./art/guests/festival.png') }
.sheet-visitors,.sheet-festivalCast { clip-path:inset(1%);border-radius:inherit }
.tilemap .cell .art.caseMarker { position:absolute;width:69%;right:-17%;top:-34%;z-index:6;box-shadow:0 0 0 1px #472336,0 2px 5px #160f25;border:2px solid #ffda83;border-radius:50%;background:#332139 }
.tilemap .cell .art.visitor { position:absolute;z-index:4;width:92%;right:-35%;bottom:8%;filter:drop-shadow(0 2px 1px #151127a6) }
.tilemap .cell .art.visitor+.visitor { right:40% }
.tilemap .cell .art.visitor+.caseMarker { width:47%;top:-42%;right:-13% }
.sheet-items { background-image:url('./art/items.webp') }
.sheet-equipment { background-image:url('./art/equipment.webp') }
.sheet-lessons { background-image:url('./art/lessons.webp') }
.sheet-furnish { background-image:url('./art/furnish.webp') }
.sheet-objects { background-image:url('./art/objects.webp') }
.sheet-foes { background-image:url('./art/foes.webp') }
.sheet-royal { background-image:url('./art/royal.webp') }
.sheet-actions { background-image:url('./art/heroines.webp') }
.sheet-wayfarers { background-image:url('./art/wayfarers.webp') }
.sheet-wayfarers.stride { background-image:url('./art/wayfarers-stride.webp') }
.sheet-town { background-image:url('./art/town.webp') }
.sheet-festival { background-image:url('./art/npcs.webp') }
.sheet-cityA { background-image:url('./art/case/cityA.webp') }
.sheet-folk1 { background-image:url('./art/case/folk1.webp') }
.sheet-folk2 { background-image:url('./art/case/folk2.webp') }
.sheet-folk3 { background-image:url('./art/case/folk3.webp') }
.sheet-folk4 { background-image:url('./art/case/folk4.webp') }
.sheet-guards { background-image:url('./art/case/guards.webp') }
.sheet-evidence { background-image:url('./art/case/evidence.webp') }
.sheet-details { background-image:url('./art/case/details.webp') }
</style>
