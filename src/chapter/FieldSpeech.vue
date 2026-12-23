<script setup lang="ts">
import { computed, watch } from 'vue'
import { useSession } from './session'
import { speakerArt } from './conversation'
import Art from './Art.vue'

const { run, roadside, panel, conversation, question, nextLine, fieldTalk, voice }=useSession()
const line=computed(()=>roadside.value[0])
const portrait=computed(()=>speakerArt(line.value,run.value.job))

// 其他面板占用视线时停在原句。切场、读档、跳过时撤掉旧定时器。
const visible=computed(()=>!panel.value && !question.value && !conversation.value && !voice.hidden.value ? line.value : undefined)
watch(visible,(current,_,cleanup)=>{
  if (!current) return
  void voice.play(current)
  cleanup(()=>{if (voice.current.value===current) voice.stop()})
},{immediate:true})
watch([visible,voice.busy],([current,busy],_,cleanup)=>{
  if (!current || busy) return
  const delay=voice.finished.value===current?380:Math.max(2800,1200+current.words.length*145)
  const timer=window.setTimeout(nextLine,delay)
  cleanup(()=>window.clearTimeout(timer))
},{immediate:true})
</script>

<template>
  <div v-if="line" class="speech">
    <button class="quote" title="下一句" @click="nextLine">
      <Art :kind="portrait"/>
      <span aria-live="polite"><b>{{ line.speaker }}</b>{{ voice.caption(line).replaceAll('{姓名}',()=>run.name) }}</span>
    </button>
    <button class="skipLines" aria-label="略过这段对话" @click="fieldTalk()">×</button>
  </div>
</template>

<style scoped>
.speech,.quote { display:flex;align-items:center;gap:7px;flex:1;min-width:0 }
.speech { padding:4px 6px;border:1px solid #8e775c;border-radius:4px;background:#11192c }
.quote { text-align:left;font-weight:500;color:var(--ink);font-size:14px;line-height:1.5 }
.quote .art { width:34px;flex:none }
.quote b { color:var(--jade);margin-right:.6em }
.skipLines { color:var(--bronze);font-size:19px;width:30px;height:34px;flex:none }
@media (max-width:600px) { .quote { font-size:13px }.quote .art { width:26px }.speech { gap:2px } }
</style>
