<script setup lang="ts">
import { computed } from 'vue'
import { artSheet } from './icons'

const props=withDefaults(defineProps<{kind:string; frame?:number}>(),{frame:0})
const tile=computed(()=>artSheet[props.kind])
const style=computed(()=>{
  const {index,cols,rows,sheet}=tile.value
  const n=index+props.frame
  const x=(n%cols)*100/(cols-1)+'%'
  return {
    backgroundSize:cols*100+'% '+rows*100+'%',
    backgroundPosition:x+' '+Math.floor(n/cols)*100/(rows-1)+'%',
    // 居民每四格依次为站姿、迈步、个人动作、收脚。
    ...(sheet==='residents' && props.frame===1 ? {'--stride-x':x,'--plant-x':(index+3)%cols*100/(cols-1)+'%'}:{}),
  }
})
</script>

<template>
  <span :class="['art','a-'+kind]" aria-hidden="true">
    <i v-if="tile" class="pixelSprite" :class="'sheet-'+tile.sheet" :style="style"></i>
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
.sheet-items { background-image:url('./art/items.webp') }
.sheet-equipment { background-image:url('./art/equipment.webp') }
.sheet-lessons { background-image:url('./art/lessons.webp') }
.sheet-furnish { background-image:url('./art/furnish.webp') }
.sheet-objects { background-image:url('./art/objects.webp') }
.sheet-foes { background-image:url('./art/foes.webp') }
.sheet-royal { background-image:url('./art/royal.webp') }
.sheet-actions { background-image:url('./art/actions.webp') }
.sheet-town { background-image:url('./art/town.webp') }
</style>
