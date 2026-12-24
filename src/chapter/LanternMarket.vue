<script setup lang="ts">
defineProps<{released?:boolean;tied?:boolean}>()
// 灯船、桥和市集都在底图内。动态层只画水面的碎光与玩家亲手放的灯。
const lights=Array.from({length:92},(_,i)=>({
  x:(i*383)%3450+5,y:946+(i*17)%172,
})).filter(({x,y})=>Math.abs(x-308)>62 && Math.abs(x-1728)>78 && Math.abs(x-3006)>58 &&
  !(x>458 && x<738 && y>1040))
</script>

<template>
  <div class="waterLights" aria-hidden="true">
    <i v-for="({x,y},i) in lights" :key="i" :style="{left:x/34.64+'%',top:y/17.44+'%',animationDelay:-(i*1.33%4)+'s'}"/>
    <svg v-if="released" class="playerLight" viewBox="0 0 72 60">
      <path v-if="tied" d="M32 42Q23 57 4 49" stroke="#e04439" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path fill="#53ffe2" stroke="#214869" stroke-width="2" d="M9 33H63L51 45H22Z"/>
      <rect x="23" y="9" width="26" height="25" rx="5" fill="#fffcba" stroke="#60f4c9" stroke-width="4"/>
    </svg>
  </div>
</template>

<style scoped>
.waterLights { position:absolute;inset:0;pointer-events:none }
.waterLights i { position:absolute;width:.25%;aspect-ratio:1;opacity:.65;background:#fffdcd;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%) }
.playerLight { position:absolute;left:53%;top:56%;width:1.55%;filter:drop-shadow(0 0 5px #5cffee) }
@media(prefers-reduced-motion:no-preference) {
  .waterLights i { animation:glimmer 4s ease-in-out infinite }
  .playerLight { animation:launchLamp 3.2s ease-out,lanternBob 3.5s 3.2s ease-in-out infinite alternate }
}
@keyframes glimmer { 0%,65%,100%{opacity:0}82%{opacity:1} }
@keyframes lanternBob { to { transform:translate(9%,6%) } }
@keyframes launchLamp { from{ transform:translate(-130%,-45%) } 30%{ transform:translate(-92%,8%) } }
</style>
