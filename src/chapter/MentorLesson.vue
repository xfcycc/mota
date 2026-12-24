<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { skills } from './content/jobs'
import { lessonSource, type Lesson } from './content/lessons'
import type { VoiceLine } from './voice'
import VoiceReplay from './VoiceReplay.vue'
import { practice, training } from './quests'
import { skillIcon } from './icons'
import { useSession } from './session'
import Art from './Art.vue'

defineProps<{hint?:VoiceLine}>()
const {run,focus,local,commit,close,present,voice}=useSession()
const plan=computed(()=>training(run.value))
const finished=shallowRef<Lesson>()

/** 教材留在背包，直到玩家亲自回应师父。完成后的两句只播放演出。 */
function start(item:Lesson) {
  const job=run.value.job!
  const part=item.dialogue
  const reply=part.lines.at(-2)!
  const reward=item.skill?skillIcon(job,item.skill):item.icon
  function study() {
    if (!local.value || finished.value) return
    const learned=practice(run.value,focus.value,item.id)
    if (!learned) return
    finished.value=learned
    commit(learned.reward,'book')
    present([part],{
      from:-2,demo:{job,skill:item.skill},note:item.reward,
    })
  }
  present([{...part,lines:part.lines.slice(0,-2)}],{
    note:'交给师父 · '+item.reward,
    choices:[
      {label:'先收好',action:()=>{}},
      {label:reply.words,icon:reward,primary:true,action:study},
    ],
  })
}
</script>

<template>
  <section v-if="finished" class="entry storyEntry">
    <div class="itemLine">
      <Art :kind="finished.skill?skillIcon(run.job!,finished.skill):finished.icon"/>
      <h3>{{ finished.reward }}</h3>
    </div>
    <small v-if="finished.skill && !run.presets[run.preset].includes(finished.skill)">未装入当前预设</small>
    <div class="actions">
      <button v-if="plan.ready.length" class="primary small" @click="finished=undefined">再请教一件</button>
      <button v-else class="primary small" @click="close">谢谢师父</button>
    </div>
  </section>
  <template v-else-if="plan.ready.length">
    <button v-for="item in plan.ready" :key="item.id" class="entry" @click="start(item)">
      <span class="itemLine">
        <Art :kind="item.icon"/>
        <span><small>{{ lessonSource(run,item) }}</small><b>请教 · {{ item.name }}</b></span>
        <span class="reward">{{ item.reward }} ›</span>
      </span>
      <small v-if="item.skill">{{ skills[run.job!][item.skill].brief }}</small>
    </button>
  </template>
  <p v-else-if="hint" class="prose">{{ voice.caption(hint) }}<VoiceReplay :line="hint"/></p>
</template>
<style scoped>
.reward { margin-left:auto;text-align:right;font-size:13px }
</style>
