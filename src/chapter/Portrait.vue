<script setup lang="ts">
import { computed } from 'vue'
import Art from './Art.vue'

const props=defineProps<{kind:string;expression:number}>()
const actors=['xiaoman','clerk','traveler','guildmistress','hero0','hero1','hero2','hero3','tutor0','tutor1','tutor2','tutor3']
const portrait=computed(()=>{
  const id=actors.indexOf(props.kind)
  if (id<0) return
  const sheet=['cast','heroes','tutors'][Math.floor(id/4)]+(props.expression<4?'1':'2')
  const cell=id%4*4+props.expression%4
  return {sheet,position:(cell%4*100/3)+'% '+(Math.floor(cell/4)*100/3)+'%'}
})
</script>
<template>
  <span v-if="portrait" class="face" :class="portrait.sheet" :style="{backgroundPosition:portrait.position}" aria-hidden="true"></span>
  <Art v-else :kind="kind"/>
</template>
<style scoped>
.face { display:block;background-size:400% 400%;background-repeat:no-repeat;aspect-ratio:1 }
.cast1 { background-image:url('./art/dialogue/cast1.webp') }
.cast2 { background-image:url('./art/dialogue/cast2.webp') }
.heroes1 { background-image:url('./art/dialogue/heroes1.webp') }
.heroes2 { background-image:url('./art/dialogue/heroes2.webp') }
.tutors1 { background-image:url('./art/dialogue/tutors1.webp') }
.tutors2 { background-image:url('./art/dialogue/tutors2.webp') }
</style>
