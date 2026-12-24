<script setup lang="ts">
import { computed, toRaw } from 'vue'
import { useSession } from './session'
import { recorded, type VoiceLine } from './voice'

const props=defineProps<{line:VoiceLine}>()
const {voice}=useSession()
const playing=computed(()=>{
  const current=voice.current.value
  return !!current && toRaw(current.source??current)===toRaw(props.line.source??props.line)
})
</script>
<template>
  <button v-if="voice.enabled.value && recorded(line)" class="voiceReplay" type="button"
    :title="playing?'停止配音':'重听这句'" :aria-label="playing?'停止配音':'重听这句'"
    @click.stop="playing?voice.stop():voice.play(line)">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path v-if="playing" fill="currentColor" d="M5 5h14v14H5z"/>
      <template v-else>
        <path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z"/>
        <path d="M16 8q4 4 0 8m3-11q7 7 0 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      </template>
    </svg>
  </button>
</template>
<style scoped>
.voiceReplay { display:inline-grid;place-items:center;vertical-align:middle;width:30px;height:28px;color:var(--jade);flex:none }
</style>
