<script setup lang="ts">
import { inject, type Ref } from 'vue'
import PixelSprite from './PixelSprite.vue'
const artStyle=inject<Ref<string>>('artStyle')
defineProps<{kind:'tower'|'save'|'flag'|'chat'}>()
</script>
<template>
  <PixelSprite v-if="artStyle==='pixel'" class="ui-icon" :kind="kind"/>
  <svg v-else class="ui-icon" viewBox="0 0 48 48" fill="none" stroke="#284772" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g v-if="kind==='tower'">
      <path fill="#ff5645" d="M23 3L39 7 23 12Z"/><path d="M23 3V18"/>
      <path fill="#fff9e7" d="M11 20H36V43H11Z"/>
      <path fill="#7dafe2" stroke="none" d="M31 21H36V43H31ZM12 21H31V25H12Z"/>
      <path fill="#3f89ef" d="M9 21L23 10 38 21Z"/>
      <path fill="#ffd056" d="M23 12L27 17 23 22 19 17Z"/>
      <path fill="#fff9e7" d="M4 43V33L2 29V23H7V27H12V23H17V30L15 33V43ZM32 43V33L30 29V23H35V27H40V23H45V30L43 33V43Z"/>
      <path fill="#42517d" d="M20 43V34A4 4 0 0 1 28 34V43Z"/>
      <path d="M9 35V38M38 35V38"/><path fill="#ffc451" d="M2 41H45V46H2Z"/>
    </g>
    <g v-else-if="kind==='save'">
      <path fill="#5ca5ec" d="M9 5H34L43 14V39Q43 43 39 43H9Q5 43 5 39V9Q5 5 9 5Z"/>
      <path fill="#fffcef" d="M14 5H32V18H14ZM12 43V27H36V43Z"/>
      <path d="M26 10V14M18 33H30M18 38H26"/>
    </g>
    <g v-else-if="kind==='flag'">
      <path fill="#ffd858" d="M5 42L12 7 17 8 10 43Z"/>
      <path fill="#fa6258" d="M15 8C25 3 29 21 44 13L39 33C26 39 22 22 11 28Z"/>
      <circle fill="#ffd858" cx="15" cy="7" r="4"/>
      <path fill="#fffbaa" stroke="none" d="M25 13L26 19 31 22 25 22 22 27 22 21 17 18 23 18Z"/>
    </g>
    <g v-else>
      <path fill="#6ac9f6" d="M14 6H34Q44 6 44 16V26Q44 36 34 36H22L11 43V36Q4 34 4 26V16Q4 6 14 6Z"/>
      <path stroke="#fff" stroke-width="4.5" d="M15 21H15.1M24 21H24.1M33 21H33.1"/>
    </g>
  </svg>
</template>
