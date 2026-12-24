<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { fieldSound } from '../battle/audio'
import { useSession } from './session'
import { speakerArt, type Choice } from './conversation'
import Art from './Art.vue'
import Portrait from './Portrait.vue'
import StoryPicture from './StoryPicture.vue'
import VoiceReplay from './VoiceReplay.vue'
import type { VoiceLine } from './voice'
import './conversation.css'

const {run,conversation,speaking,cursor,conclude,voice}=useSession()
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
const art=computed(()=>speakerArt(line.value,run.value.job))
const self=computed(()=>line.value.speaker==='你')
const who=computed(()=>self.value?run.value.name||'你':line.value.speaker)
const text=computed(()=>Array.from(voice.caption(line.value).replaceAll('{姓名}',()=>run.value.name)))
const full=computed(()=>visible.value>=text.value.length)
const last=computed(()=>cursor.value===active.value.lines.length-1)
const options=computed(()=>last.value?active.value.choices:undefined)
const choosing=computed(()=>!!options.value?.length)
const nextLabel=computed(()=>!full.value?'显示全文':choosing.value?'请选择回应':last.value?'结束对话':'下一句')
function remember() {
  seen.value.push({name:who.value,words:text.value.join(''),self:self.value,line:line.value})
}
function advance() {
  if (past.value || !conversation.value) return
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
  voice.stop()
  if (active.value.choices?.length) {
    if (full.value && !last.value) remember()
    skipped=active.value.lines.at(-1)
    cursor.value=active.value.lines.length-1
    visible.value=text.value.length
  } else conclude()
}
function history() {
  // 进记录时停当前句，回到现场时也要停掉正在回听的旧句。
  voice.stop()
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
  // 离开前面的剧情不算听过提问，跳到选择句时则照常记录。
  if (last.value) active.value.onPrompt?.()
  visible.value=reduced.matches?text.value.length:0
  if (current.expression===2) fieldSound('key')
  nextTick(()=>stage.value?.focus({preventScroll:true}))
},{immediate:true,flush:'sync'})
// 只在换句时自动发声。看完记录或切回页面时保留文字，重听由玩家点喇叭。
watch(speaking,current=>{
  if (current && current!==skipped) void voice.play(current)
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
    const delay=voice.finished.value===current?320:Math.max(1700,800+text.value.length*57)
    timer=window.setTimeout(advance,delay+(current.evidence?.length??0)*80)
  }
  cleanup(()=>window.clearTimeout(timer))
},{immediate:true})
</script>

<template>
  <section ref="stage" class="exchange" role="dialog" aria-modal="true" aria-label="对话" tabindex="-1" @keydown="keys">
    <div class="playback">
      <button v-if="!past" :aria-pressed="auto" @click="auto=!auto">
        <span aria-hidden="true">{{ auto?'Ⅱ':'▷' }}</span> 自动
      </button>
      <button :aria-pressed="past" @click="history">{{past?'返回对话':'记录'}}</button>
      <button v-if="!past" :disabled="choosing && full" @click="skipLines">跳过 <span aria-hidden="true">»</span></button>
      <button v-if="!past && active.leave" aria-label="稍后再聊" title="稍后再聊" @click="leave">×</button>
    </div>
    <section v-if="past" class="backlog panel">
      <h2>对话记录</h2>
      <div ref="transcript">
        <p v-for="(old,i) in seen" :key="i"><b :class="{self:old.self}">{{old.name}}<VoiceReplay :line="old.line"/></b>{{old.words}}<small v-if="old.line.evidence">{{old.line.evidence}}</small></p>
        <p><b :class="{self}">{{who}}</b>{{text.slice(0,visible).join('')}}<small v-if="line.evidence">{{line.evidence}}</small></p>
      </div>
    </section>
    <template v-else>
      <div class="advanceArea" :class="{illustrated:line.picture}" :style="line.picture?{'--still':'cell' in line.picture?'radial-gradient(#7a533f,#182439 75%)':'url('+line.picture.url+')'}:undefined" @click="advance">
        <StoryPicture v-if="line.picture" :picture="line.picture"/>
      </div>
      <aside v-if="line.evidence" class="discoveryPreview panel" aria-label="现场线索">
        <Art :kind="line.evidenceIcon??'clipboard'"/>
        <p>{{line.evidence}}</p>
      </aside>
      <aside v-if="active.discovery" class="discoveryPreview panel" aria-label="奖励预览">
        <Art :kind="active.discovery.icon"/>
        <div>
          <small>{{active.discovery.where}}</small>
          <b>{{active.discovery.name}}</b>
          <p>{{active.discovery.effect}}</p>
        </div>
      </aside>
      <div class="speechDeck panel" :class="{self}">
        <div class="bust" aria-hidden="true">
          <Portrait :kind="art" :expression="line.expression"/>
        </div>
        <VoiceReplay class="sayAgain" :line="line"/>
        <button class="utterance" :aria-label="nextLabel" :disabled="choosing && full" @click="advance">
          <span class="nameplate">
            <b>{{who}}</b>
            <span v-if="line.item && !line.evidence && art!==line.item.icon" class="caseItem"><Art :kind="line.item.icon"/>{{line.item.name}}</span>
          </span>
          <span :key="cursor" class="words" aria-hidden="true">{{ text.slice(0,visible).join('') }}<span class="unspoken">{{ text.slice(visible).join('') }}</span></span>
          <span class="turnHint">
            <span v-if="active.note && (last || active.demo)" class="dialogueNote">{{active.note}}</span>
            <i v-if="full && !choosing" aria-hidden="true"></i>
          </span>
        </button>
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
