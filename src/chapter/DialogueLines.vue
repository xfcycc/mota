<script setup lang="ts">
import type { Exchange } from './content/dialogue'
import { useSession } from './session'
import VoiceReplay from './VoiceReplay.vue'

defineProps<{ exchange:Exchange }>()
const { run,voice }=useSession()
</script>
<template>
  <div class="dialogueLines">
    <p v-for="(line,i) in exchange.lines" :key="i">
      <b :class="{ self:line.speaker==='你' }">{{ line.speaker }}</b>{{ voice.caption(line).replaceAll('{姓名}',()=>run.name) }}<VoiceReplay :line="line"/>
    </p>
  </div>
</template>
<style scoped>
.dialogueLines p { line-height:1.7;margin-top:7px }
.dialogueLines b { color:var(--clay);margin-right:.7em }
.dialogueLines .self { color:var(--jade) }
</style>
