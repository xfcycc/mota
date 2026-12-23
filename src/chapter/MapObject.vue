<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { gear } from './content/items'
import { siteKey, type Site } from './content/tower'
import { treasure } from './world'
import type { Run } from './model'
import Art from './Art.vue'
import MentorSprite from './MentorSprite.vue'

const props=defineProps<{run:Run;kind:string;frame:number;chest?:Site}>()
const opening=ref(false)
const prize=computed(()=>{
  const k=siteKey(props.chest!)
  return k==='f7.Q'?'star':gear[treasure(props.run,k)]?.icon??'coin'
})
// 同一局中从闭箱切换为空箱才播放，回访或读档不重复弹出奖励。
watch([()=>props.kind,()=>props.run],([kind,g],[old,prev])=>{
  opening.value=g===prev && old==='chest' && kind==='emptyChest' && !matchMedia('(prefers-reduced-motion: reduce)').matches
})
</script>

<template>
  <span class="piece" :data-kind="kind" :class="{opening}" aria-hidden="true"
    @animationend="e=>{if(e.animationName==='openChest') opening=false}">
    <MentorSprite v-if="kind.startsWith('master')" :kind="kind" :pose="frame"/>
    <Art v-else :kind="kind" :frame="frame"/>
    <Art v-if="opening" :kind="prize" class="prize"/>
    <Art v-if="kind==='herbalist' || kind==='grill'" :kind="kind==='grill'?'grillStand':'potions'" class="stall"/>
  </span>
</template>
