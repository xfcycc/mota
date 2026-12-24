<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { createVoice, VoiceLine } from '../chapter/voice'
import { audible, sound, toggleAudio, unlockBattleAudio } from './audio'
import { cuts, scenes, paintThrone, type RoyalCut } from './royal'
import { cueSheet, loadCaseArt, paintCase } from './caseStage'
import { royalCue, throne } from './royalMusic'
import { useMusicPlayer } from '../chapter/music'
import type { Job } from '../chapter/model'
import Portrait from '../chapter/Portrait.vue'
import hallUrl from '../chapter/art/places/f10.webp'
import posesUrl from './royal-poses.webp'

const props=defineProps<{cut:RoyalCut;player:string;job?:Job;from?:number;broken?:boolean;preview?:boolean;startPaused?:boolean;voice:ReturnType<typeof createVoice>}>()
const emit=defineEmits<{done:[];back:[]}>()
const root=ref<HTMLElement>(), canvas=ref<HTMLCanvasElement>()
const cut=ref(props.cut)
const current=computed(()=>scenes[cut.value])
const mapArt=loadCaseArt()
const durations=ref<number[]>([])
const sceneText=computed(()=>cueSheet(cut.value,durations.value))
const running=ref(!props.preview), paused=ref(!!props.startPaused), ready=ref(false)
const elapsed=ref(0), reel=ref(false)
const hall=new Image(),sheet=new Image()
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const quiet=ref(reduce.matches)
let raf=0, last=0, soundIndex=0, closed=false
const offset=computed(()=>cut.value==='entrance'?0:current.value.length)
const total=computed(()=>offset.value+sceneText.value.length)
const onMap=computed(()=>running.value && offset.value>0 && elapsed.value>=offset.value)
const titleVisible=computed(()=>ready.value && !onMap.value && (!running.value || quiet.value || paused.value && elapsed.value===0 || elapsed.value>=current.value.titleAt))
const lineIndex=computed(()=>{
  const position=elapsed.value-offset.value
  const next=sceneText.value.starts.findIndex(t=>t>position)
  return next<0?sceneText.value.lines.length-1:next-1
})
// 实战只上报镜头节拍，沿用章节播放器。独立预览才在这里播放音乐。
const musicCue=computed(()=>{
  const line=lineIndex.value
  const sinceStrike=cut.value==='kneel' && line===4 ? elapsed.value-offset.value-sceneText.value.strikeAt : 0
  return royalCue(cut.value,line,sinceStrike)
})
const musicPaused=computed(()=>paused.value || (cut.value==='entrance' && !ready.value))
defineExpose({musicCue,musicPaused})
if (props.preview) {
  useMusicPlayer(()=>running.value ? throne : undefined,
    ()=>audible.value && !musicPaused.value ? 30 : 0,props.voice.busy,()=>musicCue.value)
}
const quote=computed<VoiceLine|undefined>(()=>running.value && ready.value?sceneText.value.lines[lineIndex.value]:undefined)
const portrait=computed(()=>quote.value?.speaker==='你'?'hero'+(props.job??1):quote.value?.speaker==='小穗'?'sui':'instructor')
const expression=computed(()=>cut.value==='decree'&&[1,2,4].includes(lineIndex.value)?2:
  cut.value==='shatter'&&lineIndex.value===4?1:3)
function speak() {
  const line=quote.value
  if (line && !paused.value && !props.voice.hidden.value) void props.voice.play(line)
}
watch(quote,speak)
// 首句立绘加载完毕时可能已暂停或切到后台。恢复时区分未开始、暂停中和已说完的台词。
watch([paused,props.voice.hidden],([hold,hidden])=>{
  if (hold || hidden) props.voice.hold(true)
  else if (props.voice.busy.value) props.voice.hold(false)
  else if (quote.value!==props.voice.finished.value) speak()
},{flush:'sync'})
watch(props.voice.duration,length=>{
  if (length && props.voice.current.value===quote.value) durations.value[lineIndex.value]=length
})

function draw() {
  const el=canvas.value
  const c=el?.getContext('2d')
  if (!ready.value || !el || !c) return
  const resolution=Math.min(window.devicePixelRatio||1,1600/Math.max(el.clientWidth,el.clientHeight))
  const w=Math.round(el.clientWidth*resolution),h=Math.round(el.clientHeight*resolution)
  if (!w || !h) return
  if (el.width!==w || el.height!==h) { el.width=w;el.height=h }
  if(onMap.value) {
    paintCase(c,mapArt,cut.value,elapsed.value-offset.value,sceneText.value,props.job??1,quiet.value)
    return
  }
  const from=props.from??Math.max(0,cuts.indexOf(cut.value)-1)
  paintThrone(c,hall,sheet,cut.value,elapsed.value,from,!!props.broken,quiet.value || !running.value)
}
function play(next:RoyalCut,all=false) {
  sound.stop()
  unlockBattleAudio()
  cut.value=next
  durations.value=[]
  reel.value=all
  elapsed.value=0
  soundIndex=0
  paused.value=false
  running.value=true
  root.value?.focus({preventScroll:true})
  resume()
}
function finish() {
  if (closed || !running.value) return
  cancelAnimationFrame(raf)
  props.voice.stop()
  sound.stop()
  if (props.preview) {
    const next=cuts[cuts.indexOf(cut.value)+1]
    if (reel.value && next) { play(next,true);return }
    running.value=false
    paused.value=false
    draw()
  } else {
    closed=true
    emit('done')
  }
}
function tick(now:number) {
  if (closed || !running.value || paused.value || document.hidden) return
  const previous=elapsed.value
  const line=lineIndex.value
  const next=sceneText.value.starts[line+1]
  const end=next===undefined?total.value:offset.value+next
  const step=previous+Math.min(100,Math.max(0,now-last))/1000
  // 每句单独等候已配音的音轨。字幕版按文字长度留出阅读时间。
  if (!props.voice.busy.value || (props.voice.duration.value && step<end)) elapsed.value=Math.min(total.value,step)
  last=now
  const sounds=current.value.sounds
  while (soundIndex<sounds.length && elapsed.value>=sounds[soundIndex][0]) {
    const cue=sounds[soundIndex++][1]
    if (audible.value) sound.royal(cue)
  }
  const at=(t:number)=>previous<offset.value+t && elapsed.value>=offset.value+t
  const struck=cut.value==='kneel' && at(sceneText.value.strikeAt)
  if (onMap.value && audible.value) {
    const cue=sceneText.value.starts
    if (cut.value==='shatter' && at(cue[3]+.67)) sound.royal('iron')
    if (cut.value==='decree' && at(cue[9])) sound.royal('break')
    if (cut.value==='decree' && at(cue[11]+1.45)) sound.royal('steel')
    if (cut.value==='kneel') {
      const impact=sceneText.value.strikeAt
      if (struck) sound.royal('burst')
      if (at(impact+.32)) sound.royal('fall')
      if (at(impact+.66)) sound.royal('coin')
    }
  }
  if (elapsed.value>=total.value && !props.voice.busy.value) { finish();return }
  if (!quiet.value || previous===0 || line!==lineIndex.value || struck || previous<offset.value&&onMap.value) draw()
  raf=requestAnimationFrame(tick)
}
function resume() {
  cancelAnimationFrame(raf)
  if (!running.value || paused.value || document.hidden || !ready.value) return
  last=performance.now()
  raf=requestAnimationFrame(tick)
}
function pause() {
  // 刷新恢复的演出靠这次手势唤醒语音，游戏音效可以单独关闭。
  if (paused.value && props.voice.enabled.value) sound.unlock()
  paused.value=!paused.value
  if (paused.value) { cancelAnimationFrame(raf);sound.stop() }
  else { unlockBattleAudio();resume() }
}
function visibility() {
  if (document.hidden) cancelAnimationFrame(raf)
  else resume()
}
function motion() { quiet.value=reduce.matches;draw() }
function keyboard(e:KeyboardEvent) {
  if (e.key==='Escape') {
    if (running.value) finish()
    else if (props.preview) emit('back')
  } else if (e.key===' ' && e.target===root.value && running.value) {
    e.preventDefault()
    if (!e.repeat) pause()
  }
}
onMounted(async()=>{
  root.value?.focus({preventScroll:true})
  window.addEventListener('resize',draw)
  document.addEventListener('visibilitychange',visibility)
  reduce.addEventListener('change',motion)
  hall.src=hallUrl
  sheet.src=posesUrl
  try {
    await Promise.all([hall,sheet,...Object.values(mapArt)].map(image=>image.decode()))
  } catch {
    // 资源加载失败时仍然把控制权交还战斗，不改战果。
    if (!closed) props.preview?emit('back'):finish()
    return
  }
  if (closed) return
  ready.value=true
  draw()
  resume()
})
onBeforeUnmount(()=>{
  closed=true
  if (props.voice.current.value===quote.value) props.voice.stop()
  cancelAnimationFrame(raf)
  window.removeEventListener('resize',draw)
  document.removeEventListener('visibilitychange',visibility)
  reduce.removeEventListener('change',motion)
  sound.stop()
})
</script>

<template>
  <section ref="root" class="royalScene" :class="[cut,{paused,idle:!running,onMap}]" tabindex="-1"
    role="dialog" aria-modal="true" :aria-label="'空王座 · '+current.name" @keydown="keyboard">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <div class="shade"></div>
    <div class="sceneBar">
      <button v-if="preview" class="return" @click="emit('back')">‹ 返回演示</button>
      <span v-else>第十层　{{onMap?current.name+'　/　'+current.title:'空王座'}}</span>
      <div>
        <button :aria-label="preview?'演出声音':'游戏音效'" :aria-pressed="audible" @click="toggleAudio">{{ preview?'声音':'音效' }}{{ audible?'开':'关' }}</button>
        <template v-if="running">
          <button @click="pause">{{paused?'继续':'暂停'}}</button>
          <button @click="finish">跳过 <span aria-hidden="true">»</span></button>
        </template>
      </div>
    </div>
    <div v-if="titleVisible" :key="cut" class="royalHeading">
      <div class="sigil" aria-hidden="true">
        <svg viewBox="0 0 64 42" fill="currentColor">
          <g fill="none" stroke="currentColor" stroke-width="3.5"><circle cx="28" cy="16" r="12"/><path d="M36 25l13 13M22 16q0-6 6-6"/></g>
        </svg>
      </div>
      <p>{{current.kicker}}</p>
      <h1>{{current.title}}</h1>
      <div class="engraving" aria-hidden="true"><i></i></div>
    </div>
    <div v-if="quote" class="royalQuote" aria-live="polite">
      <Portrait v-if="onMap" :kind="portrait" :expression="expression"/>
      <div><b>{{quote.speaker==='你'?player:quote.speaker}}</b><p>{{quote.words.replaceAll('{姓名}',()=>player)}}</p></div>
    </div>
    <div v-if="!running" class="royalChoices">
      <button class="playAll" :disabled="!ready" @click="play('entrance',true)">▶　播放全段</button>
      <nav aria-label="单幕演出">
        <button v-for="s in cuts" :key="s" :disabled="!ready" @click="play(s)">{{scenes[s].name}}</button>
      </nav>
    </div>
    <div v-else class="elapsed" aria-hidden="true"><i :style="{transform:'scaleX('+elapsed/total+')'}"></i></div>
  </section>
</template>

<style scoped>
.royalScene {
  --gold:#ffdb8c;--accent:#f3ac52;
  color:#fff3d3;background:#0a0611;position:fixed;z-index:100;inset:0;overflow:hidden;
  isolation:isolate;outline:none;font:500 16px/1.5 system-ui,sans-serif
}
.royalScene canvas,.shade { width:100%;height:100%;position:absolute;inset:0;pointer-events:none }
.royalScene canvas { animation:reveal .5s ease-out both }
.shade {
  background:linear-gradient(90deg,#090613e8 0%,#140b1eb3 27%,#130b1d35 53%,#1a0a1800 70%,#0d071646),
    linear-gradient(#0a0510e8,#190a2400 20%,transparent 64%,#0d0713da 82%,#080510 96%);
  box-shadow:inset 0 0 7vw #0b071952
}
.shatter { --accent:#ff845a }
.decree { --accent:#ff7238 }
.kneel { --accent:#ffce8a }
.sceneBar { position:absolute;display:flex;justify-content:space-between;align-items:center;top:max(4svh,env(safe-area-inset-top));left:4%;right:4% }
.sceneBar>span { font-weight:680;color:var(--gold);font-size:clamp(12px,1.3vw,18px);letter-spacing:.12em;text-shadow:0 2px 3px #000 }
.sceneBar>div { display:flex;align-items:center;gap:6px }
.royalScene button { background:#110e20ba;color:#fff1cd;border:1px solid #e6bc7a7a;min-height:37px;padding:5px 14px;font-size:14px;border-radius:3px }
.royalScene button:hover,.royalScene button:focus-visible { background-color:#483245;border-color:var(--gold) }
.royalHeading {
  position:absolute;width:47%;left:3%;top:43%;transform:translateY(-50%);text-align:center;
  text-shadow:0 2px 4px #130617,0 0 20px #190b27;animation:inscribe .65s ease-out both
}
.sigil,.engraving { display:flex;align-items:center;justify-content:center;gap:10px;color:var(--gold) }
.sigil svg { width:clamp(40px,5vw,77px);filter:drop-shadow(0 1px 5px #ffc85288) }
.sigil::before,.sigil::after,.engraving::before,.engraving::after { content:"";width:25%;height:1px;background:linear-gradient(90deg,transparent,var(--accent)) }
.sigil::after,.engraving::after { rotate:180deg }
.royalHeading p { margin:1.4svh 0 .7svh;font-size:clamp(14px,1.7vw,24px);letter-spacing:.55em;text-indent:.55em;font-weight:700;color:var(--gold) }
.royalHeading h1 {
  margin:0 0 2.6svh;font:900 clamp(30px,min(5.35vw,10svh),95px)/1.24 "Songti SC","STSong",serif;
  color:#ffe5a4;letter-spacing:.055em;white-space:nowrap;
  background:linear-gradient(#fffcef 14%,#ffe3a2 48%,#f8b054 85%);background-clip:text;-webkit-text-fill-color:transparent;
  text-shadow:none;filter:drop-shadow(0 3px 1px #35172c) drop-shadow(0 0 12px #e46b2440)
}
.engraving i { width:9px;height:9px;background:var(--gold);rotate:45deg;box-shadow:0 0 12px var(--accent) }
.engraving::before,.engraving::after { width:36% }
.royalQuote,.royalChoices { position:absolute;bottom:max(4.8svh,env(safe-area-inset-bottom));left:5%;width:90%;text-align:center }
.royalQuote { display:grid;gap:.8svh;text-shadow:0 2px 4px #000 }
.royalQuote b { font-size:clamp(14px,1.35vw,22px);color:var(--gold);letter-spacing:.18em }
.royalQuote p { margin:0;font-size:clamp(17px,2vw,29px);font-weight:600;letter-spacing:.05em;text-wrap:balance }
.royalChoices,.royalChoices nav { display:flex;align-items:center;justify-content:center;gap:10px }
.royalChoices button { min-width:80px }
.royalChoices .playAll { padding:10px 22px;margin-right:12px;background:linear-gradient(#ffe49c,#e99c43);box-shadow:inset 0 0 0 2px #973f25;min-height:46px;color:#3a1f1a;font-size:16px }
.elapsed { position:absolute;left:0;right:0;bottom:0;height:3px;background:#46394b }
.elapsed i { display:block;height:100%;transform-origin:left;background:var(--gold) }
@keyframes reveal {from{opacity:0}}
@keyframes inscribe {from{opacity:0;filter:blur(4px);translate:-1.6vw 0}}
@media (max-aspect-ratio:9/8) {
  .shade { background:linear-gradient(#0a0615dc,#190c2411 25%,transparent 48%,#10091bbb 62%,#0e0819f0 78%,#070410 100%) }
  .royalHeading { top:65%;left:3%;width:94% }
  .royalHeading p { font-size:clamp(13px,3.5vw,21px);margin:.6svh 0 }
  .royalHeading h1 { font-size:clamp(31px,min(10.4vw,6svh),64px);margin-bottom:1.5svh }
  .sigil svg { width:5.3svh }
  .royalQuote { bottom:6svh }
  .royalQuote p { font-size:clamp(15px,4vw,24px) }
  .royalChoices { flex-direction:column }
  .royalChoices .playAll { margin-right:0 }
}
@media(max-width:680px) {
  .sceneBar button { padding:5px 8px;font-size:12px }
  .royalChoices nav { gap:5px }
  .royalChoices button { min-width:55px;padding-inline:11px;font-size:13px }
}
@media(max-height:500px) {
  .royalQuote { gap:0;bottom:3svh }
  .royalQuote p { font-size:15px }
  .royalChoices,.royalChoices nav { gap:5px }
  .royalChoices button,.royalChoices .playAll { padding:5px 10px;min-height:34px;font-size:13px;min-width:54px }
}
.onMap .shade { background:linear-gradient(#060416e3,transparent 23%,transparent 61%,#060313c2 83%,#060313f5) }
.onMap .royalQuote {
  width:min(91%,760px);left:50%;transform:translateX(-50%);background:linear-gradient(95deg,#181426ed,#201627ed);
  border:1px solid #e9b57888;border-left:4px solid #ffb66e;display:flex;text-align:left;align-items:center;
  border-radius:6px;gap:clamp(12px,2vw,22px);padding:9px clamp(12px,2vw,24px);min-height:96px;
}
.onMap .royalQuote .face { width:clamp(68px,min(12vw,12vh),112px);flex:none }
.onMap .royalQuote p {font-size:clamp(16px,1.64vw,23px);line-height:1.55;text-wrap:pretty}
@media (max-height:500px){
  .onMap .royalQuote { min-height:56px;padding:4px 12px }
  .onMap .royalQuote .face {width:55px}
  .onMap .royalQuote p {font-size:14px}
}
</style>
