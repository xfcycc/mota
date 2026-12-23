<script setup lang="ts">
import { computed } from 'vue'
const props=defineProps<{kind:string}>()
const role=computed(()=>props.kind.split('.')[0])
const item=computed(()=>props.kind.split('.')[1])
</script>

<template>
  <!-- 书的装帧区分楼层，封面与拓片沿用同一枚职业纹样。 -->
  <g v-if="item.startsWith('manual') || item==='trace'" transform="rotate(-9 32 32)">
    <g v-if="item==='manualC' || item==='manualD'">
      <path d="M11 15Q11 8 18 8H54V57H17Q10 57 10 50Z" fill="#944c39"/>
      <path d="M16 46H53V54H16Q9 50 16 46Z" fill="#fff0b4"/>
      <path d="M10 50V12Q10 6 17 6H55V46H17Q10 46 10 50Z" :fill="item==='manualC'?'#35afa0':'#b44d56'"/>
      <path d="M18 8V44M47 9H23" stroke="#ffefa8"/>
      <path d="M40 47H48V60L44 56L40 60Z" fill="#efae3e" stroke-width="2"/>
      <path v-if="item==='manualD'" d="M9 15H19M9 25H19M9 35H19" stroke="#ffd35e" stroke-width="5"/>
    </g>
    <g v-else-if="item==='manualY'">
      <path d="M12 11H55L51 44L44 41L39 51L32 46L26 54H10Z" fill="#f4ca84"/>
      <path d="M11 7H54Q60 11 54 16H11Z" fill="#fff3bd"/>
      <path d="M9 7V56M55 11H60" stroke-width="6"/>
      <path d="M7 12H15V49H7Z" fill="#8065a6"/>
    </g>
    <g v-else>
      <path d="M11 9L24 11L29 7L55 9L51 25L55 31L53 56L31 54L24 57L9 52L13 42L9 37Z" :fill="role==='mentor2'?'#fffbee':'#ebd19f'"/>
      <path d="M16 16H47M18 48H41" stroke="#bc8b59" stroke-width="2"/>
      <path v-if="role==='mentor2'" d="M14 40L22 34L18 28L25 22M13 34L21 41M16 27L24 30M19 21L26 25" stroke="#bc4944" stroke-width="2"/>
    </g>
    <g :transform="item==='manualC'||item==='manualD'?'translate(36 27)':'translate(33 32)'" fill="#ffe37b" stroke-width="2.4">
      <path v-if="role==='mentor0'" d="M-9 10L5-10L11-12L10-5L-6 9ZM8 11L-9-5L-11-12L-5-10L11 9ZM-11 3L-3 10M3 10L11 3"/>
      <path v-else-if="role==='mentor1'" d="M0-14L4-4L14 0L4 4L0 14L-4 4L-14 0L-4-4Z"/>
      <path v-else-if="role==='mentor2'" d="M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z"/>
      <path v-else d="M0-13L11-9Q12 6 0 13Q-12 6-11-9ZM0-7V6"/>
    </g>
  </g>
  <g v-else-if="item==='token'">
    <g v-if="role==='mentor0'" transform="rotate(42 32 32)">
      <path d="M28 38H36V60H28Z" fill="#59958c"/>
      <path d="M24 41V13L32 2L40 13V22L35 25L40 28V41Z" fill="#e1a760"/>
      <path d="M30 15V36" stroke="#fff2bb"/>
      <rect x="16" y="38" width="32" height="7" rx="3" fill="#ac6645"/>
    </g>
    <g v-else-if="role==='mentor1'">
      <path d="M32 4L41 22L60 25L46 39L49 58L32 49L14 58L18 38L4 25L23 22Z" fill="#8bd6fc"/>
      <path d="M32 6L32 33L9 26L24 23Z" fill="white" stroke="none"/>
      <path d="M17 54L32 33L47 54L32 47Z" fill="#9075d1" stroke="none"/>
      <path d="M41 23L32 33L45 38" stroke="#d8f9ff"/>
    </g>
    <g v-else-if="role==='mentor2'">
      <path d="M4 27L31 34L60 27L47 51H17Z" fill="#d86070"/>
      <path d="M13 38L32 10L51 38Z" fill="#fff8da"/>
      <path d="M32 11L32 38L13 38Z" fill="#ffd06e"/>
      <path d="M3 27L32 37L61 27L48 51H16Z" fill="#ff9292"/>
      <path d="M32 37L16 51M42 39L49 37" stroke="#fff4d0"/>
      <path d="M11 56Q19 61 28 56Q38 61 51 56" stroke="#599eac"/>
    </g>
    <g v-else>
      <path d="M33 15Q26-4 23 9L25 16" stroke="#935538"/>
      <path d="M5 27L19 21L20 33Z" fill="#f08034"/>
      <path d="M59 29Q61 57 30 56Q9 55 12 38L18 33C5 17 22 6 34 14Q45 20 40 31Q47 36 59 29Z" fill="#ffce56"/>
      <path d="M26 40Q38 33 48 40Q38 55 26 45" fill="#efa43b"/>
      <circle cx="22" cy="23" r="2" fill="#522d26"/>
    </g>
  </g>
  <g v-else-if="role==='mentor0'">
    <g v-for="n in [0,1]" :key="n" :transform="n?'translate(22 5) rotate(-9 20 30)':'rotate(12 20 30)'">
      <path d="M20 28Q2 2 20 5Q38 2 20 28Z" stroke="#a4533f"/>
      <path d="M14 28H26L32 52L22 49L20 56L9 52Z" :fill="n?'#48a7ad':'#dc5652'"/>
      <rect x="13" y="20" width="14" height="10" rx="4" fill="#ffd979"/>
    </g>
  </g>
  <g v-else-if="role==='mentor3'">
    <path d="M32 4L57 13L54 37Q51 49 32 60Q13 49 10 37L7 13Z" fill="#d39b52"/>
    <path d="M32 11L50 18L47 36Q44 44 32 52Q20 44 17 36L14 18Z" fill="#447d9c"/>
    <path d="M32 17V44M22 27H42" stroke="#ffe194" stroke-width="6"/>
    <path d="M54 26L46 30L50 34"/>
  </g>
  <g v-else transform="rotate(10 32 32)">
    <path d="M12 5H40L54 19V58H12Z" fill="#fff4cf"/>
    <path d="M40 5V19H54" fill="#cc9453"/>
    <g v-if="role==='mentor1'">
      <circle cx="31" cy="32" r="14" stroke="#8967af"/>
      <path d="M30 12V52M17 32H49M24 38L37 26" stroke="#8967af" stroke-width="2"/>
      <circle cx="31" cy="32" r="5" fill="#f3ba51"/>
    </g>
    <g v-else>
      <path d="M20 16H32M20 23H40M20 30H30" stroke="#b58555"/>
      <path d="M36 51C14 39 30 30 36 38C43 30 55 39 36 51Z" fill="#d8686b"/>
    </g>
  </g>
</template>
