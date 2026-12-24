<script setup lang="ts">
import { computed } from 'vue'
import Art from './Art.vue'

const props=defineProps<{kind:string;expression:number}>()
const actors=['xiaoman','clerk','','guildmistress','','hero1','hero2','','tutor0','tutor1','tutor2','tutor3',
  'traveler','hero0','hero3','sui','sage','inspector','pupil','instructor',
  'postman','porter','watchman','curator','stranger','baker','jarl','grill',
  'child','medic','youngSage','oldKing']
const portrait=computed(()=>{
  const id=actors.indexOf(props.kind)
  if (!props.kind || id<0) return
  const group=Math.floor(id/4)
  const sheet=group>=5?'portraits'+(group-4):['cast','heroes','tutors','wayfarers','caseFaces'][group]+(props.expression<4?'1':'2')
  const cell=id%4*4+(group>=5?[0,1,2,3,3,1,2,3][props.expression]:props.expression%4)
  return {sheet,position:(cell%4*100/3)+'% '+(Math.floor(cell/4)*100/3)+'%'}
})
</script>
<template>
  <span v-if="portrait" class="face" :class="portrait.sheet" :style="{backgroundPosition:portrait.position}" aria-hidden="true"></span>
  <Art v-else :kind="kind" :frame="kind.startsWith('guest')?[0,1,2,3,3,1,2,3][expression]:0"/>
</template>
<style scoped>
.face { display:block;background-size:400% 400%;background-repeat:no-repeat;aspect-ratio:1 }
.cast1 { background-image:url('./art/dialogue/cast1.webp') }
.cast2 { background-image:url('./art/dialogue/cast2.webp') }
.heroes1 { background-image:url('./art/dialogue/heroes1.webp') }
.heroes2 { background-image:url('./art/dialogue/heroes2.webp') }
.tutors1 { background-image:url('./art/dialogue/tutors1.webp') }
.tutors2 { background-image:url('./art/dialogue/tutors2.webp') }
.wayfarers1 { background-image:url('./art/dialogue/wayfarers1.webp') }
.wayfarers2 { background-image:url('./art/dialogue/wayfarers2.webp') }
.caseFaces1 { background-image:url('./art/dialogue/case.webp') }
.caseFaces2 { background-image:url('./art/case/castB.webp') }
.portraits1 { background-image:url('./art/case/portraits1.webp') }
.portraits2 { background-image:url('./art/case/portraits2.webp') }
.portraits3 { background-image:url('./art/case/portraits3.webp') }
</style>
