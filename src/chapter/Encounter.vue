<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { fieldSound } from '../battle/audio'
import { useSession } from './session'
import { speakerArt, type Choice } from './conversation'
import Art from './Art.vue'
import Portrait from './Portrait.vue'
import VoiceReplay from './VoiceReplay.vue'
import { recorded, type VoiceLine } from './voice'
import './conversation.css'

const {run,scene,conversation,speaking,cursor,conclude,voice}=useSession()
const stage=ref<HTMLElement>()
const transcript=ref<HTMLElement>()
const auto=ref(!!conversation.value?.auto),past=ref(false)
const {hidden}=voice
let skipped:VoiceLine|undefined
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const seen=ref<{name:string;words:string;self:boolean;line:VoiceLine}[]>([])
const visible=ref(0)
const active=computed(()=>conversation.value!)
const line=computed(()=>speaking.value!)
// 新局第一句出现在首次交互之前，浏览器此时可能尚未允许发声。
const opening=run.value.scene==='hall' && !run.value.steps && run.value.preference===null && run.value.job===null
const awaitingTap=ref(opening && !navigator.userActivation?.hasBeenActive && voice.enabled.value && recorded(line.value))
const art=computed(()=>speakerArt(line.value,run.value.job))
const self=computed(()=>line.value.speaker==='你')
const who=computed(()=>self.value?run.value.name||'你':line.value.speaker)
const text=computed(()=>Array.from(voice.caption(line.value).replaceAll('{姓名}',()=>run.value.name)))
const full=computed(()=>visible.value>=text.value.length)
const last=computed(()=>cursor.value===active.value.lines.length-1)
const options=computed(()=>last.value?active.value.choices:undefined)
const choosing=computed(()=>!!options.value?.length)
const nextLabel=computed(()=>awaitingTap.value?'播放开场对白':!full.value?'显示全文':choosing.value?'请选择回应':last.value?'结束对话':'下一句')
function remember() {
  seen.value.push({name:who.value,words:text.value.join(''),self:self.value,line:line.value})
}
function advance() {
  if (past.value || !conversation.value) return
  if (awaitingTap.value) { awaitingTap.value=false;return }
  if (!full.value) { visible.value=text.value.length;return }
  if (choosing.value) return
  remember()
  if (last.value) conclude()
  else cursor.value++
}
function reply(choice:Choice) {
  remember()
  conclude(choice)
}
function leave() {
  const done=active.value.leave
  if (!done) return
  conversation.value=undefined
  done()
}
function skipLines() {
  awaitingTap.value=false
  voice.stop()
  if (active.value.choices?.length) {
    if (full.value && !last.value) remember()
    skipped=active.value.lines.at(-1)
    cursor.value=active.value.lines.length-1
    visible.value=text.value.length
  } else conclude()
}
function history() {
  past.value=!past.value
  if (past.value) nextTick(()=>{
    if (transcript.value) transcript.value.scrollTop=transcript.value.scrollHeight
  })
}
function keys(e:KeyboardEvent) {
  if (e.key==='Escape') {
    if (past.value) history()
    else if (active.value.leave) leave()
    else if (!choosing.value || !full.value) skipLines()
    return
  }
  if (past.value || e.target instanceof HTMLButtonElement || e.repeat || !['Enter',' '].includes(e.key)) return
  e.preventDefault()
  advance()
}
onMounted(()=>stage.value?.focus({preventScroll:true}))

// 场景连续衔接时沿用记录和播放偏好。计时器只在当前这一句有效。
watch(speaking,current=>{
  if (!current) return
  visible.value=reduced.matches?text.value.length:0
  if (current.expression===2) fieldSound('key')
  nextTick(()=>stage.value?.focus({preventScroll:true}))
},{immediate:true,flush:'sync'})
watch([speaking,past,hidden,awaitingTap],([current,reading,away,waiting])=>{
  if (!current) return
  if (reading || away || waiting || current===skipped) voice.stop()
  else void voice.play(current)
},{immediate:true})
watch([speaking,past,hidden,auto,full,voice.busy],([current,reading,away,play,shown,busy],_,cleanup)=>{
  if (!current || reading || away) return
  let timer:number
  if (!shown) {
    const type=()=>{
      const char=text.value[visible.value++]
      if (!full.value) timer=window.setTimeout(type,/[！？。…]/.test(char)?125:/[，、]/.test(char)?68:32)
    }
    timer=window.setTimeout(type,40)
  } else if (play && !choosing.value && !busy) {
    timer=window.setTimeout(advance,voice.finished.value===current?320:Math.max(1700,800+text.value.length*57))
  }
  cleanup(()=>window.clearTimeout(timer))
},{immediate:true})
</script>

<template>
  <section ref="stage" class="exchange" role="dialog" aria-modal="true" aria-label="对话" tabindex="-1" @keydown="keys">
    <div class="storyTools">
      <div class="placeName"><Art kind="north"/><b>{{scene.floor}}F</b>{{scene.name}}</div>
      <div class="playback">
        <button v-if="!past" :aria-pressed="auto" @click="awaitingTap=false;auto=!auto">
          <span aria-hidden="true">{{ auto?'Ⅱ':'▷' }}</span> 自动
        </button>
        <button :aria-pressed="past" @click="history">{{past?'返回对话':'记录'}}</button>
        <button v-if="!past" :disabled="choosing && full" @click="skipLines">跳过 <span aria-hidden="true">»</span></button>
        <button v-if="!past && active.leave" aria-label="稍后再聊" title="稍后再聊" @click="leave">×</button>
      </div>
    </div>
    <section v-if="past" class="backlog panel">
      <h2>对话记录</h2>
      <div ref="transcript">
        <p v-for="(old,i) in seen" :key="i"><b :class="{self:old.self}">{{old.name}}<VoiceReplay :line="old.line"/></b>{{old.words}}</p>
        <p><b :class="{self}">{{who}}</b>{{text.slice(0,visible).join('')}}</p>
      </div>
    </section>
    <template v-else>
      <div class="advanceArea" aria-hidden="true" @click="advance"></div>
      <div class="speechDeck panel" :class="{self}">
        <div class="bust" :key="art" aria-hidden="true">
          <Portrait :kind="art" :expression="line.expression"/>
        </div>
        <VoiceReplay v-if="!awaitingTap" class="sayAgain" :line="line"/>
        <button class="utterance" :aria-label="nextLabel" :disabled="choosing && full" @click="advance">
          <span class="nameplate"><b>{{who}}</b><span v-if="line.title">{{line.title}}</span></span>
          <span class="words" aria-hidden="true">{{ text.slice(0,visible).join('') }}<span class="unspoken">{{ text.slice(visible).join('') }}</span></span>
          <span class="turnHint">
            <span v-if="awaitingTap">▶ 点按播放开场对白</span>
            <span v-else-if="active.lines.length>1">{{cursor+1}} / {{active.lines.length}}</span>
            <i v-if="full && !choosing" aria-hidden="true"></i>
          </span>
        </button>
        <div v-if="active.note && (last || active.demo)" class="dialogueNote">{{active.note}}</div>
        <div v-if="options?.length" class="answers" :class="{many:options.length>2}" :style="{visibility:full?'visible':'hidden'}">
          <button v-for="choice in options" :key="choice.label" :class="choice.primary?'primary':'btn'" @click="reply(choice)">
            <Art v-if="choice.icon" :kind="choice.icon"/>
            <span><small v-if="choice.hint">{{choice.hint}}</small>{{choice.label}}</span>
          </button>
        </div>
      </div>
      <span class="srLine" aria-live="polite">{{ who }}　{{ text.join('') }}</span>
    </template>
  </section>
</template>
