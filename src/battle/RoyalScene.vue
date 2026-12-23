<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { createVoice, VoiceLine } from '../chapter/voice'
import { audible, sound, toggleAudio, unlockBattleAudio } from './audio'
import { cuts, scenes, paintThrone, type RoyalCut } from './royal'
import { eventDialogue } from '../chapter/content/dialogue'
import hallUrl from '../chapter/art/places/f10.webp'
import posesUrl from './royal-poses.webp'

const props=defineProps<{cut:RoyalCut;player:string;from?:number;broken?:boolean;preview?:boolean;voice?:ReturnType<typeof createVoice>}>()
const emit=defineEmits<{done:[];back:[]}>()
const root=ref<HTMLElement>(), canvas=ref<HTMLCanvasElement>()
const cut=ref(props.cut)
const current=computed(()=>scenes[cut.value])
const intro=eventDialogue('f10.before')[0].lines
const running=ref(!props.preview), paused=ref(false), ready=ref(false)
const elapsed=ref(0), reel=ref(false)
const hall=new Image(),sheet=new Image()
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const quiet=ref(reduce.matches)
let raf=0, last=0, soundIndex=0, closed=false
const titleVisible=computed(()=>ready.value && (!running.value || quiet.value || elapsed.value>=current.value.titleAt))
const replying=ref(false)
const quote=computed<VoiceLine|undefined>(()=>{
  if (!running.value || !ready.value) return
  if (cut.value==='entrance') return intro[replying.value?1:0]
  if (cut.value==='shatter') return {speaker:'王座铠甲',words:'这面盾已经守了十七年。现在，轮到剑了。'}
  if (cut.value==='decree') return {speaker:'王座铠甲',words:'奉第七十一代魔王令，守城，直至……'}
  return {speaker:'空王座',words:props.broken?'你身上的断剑轻轻一震。铠甲把剑柄转向了你。':'礼剑的残影在掌中亮起。铠甲把剑柄转向了你。'}
})
watch([quote,paused,()=>props.voice?.hidden.value],([line,hold,hidden])=>{
  if (!props.voice || !line) return
  if (hold || hidden) props.voice.stop()
  else void props.voice.play(line)
})

function draw() {
  const el=canvas.value
  const c=el?.getContext('2d')
  if (!ready.value || !el || !c) return
  const resolution=Math.min(window.devicePixelRatio||1,1600/Math.max(el.clientWidth,el.clientHeight))
  const w=Math.round(el.clientWidth*resolution),h=Math.round(el.clientHeight*resolution)
  if (!w || !h) return
  if (el.width!==w || el.height!==h) { el.width=w;el.height=h }
  const from=props.from??Math.max(0,cuts.indexOf(cut.value)-1)
  paintThrone(c,hall,sheet,cut.value,elapsed.value,from,!!props.broken,quiet.value || !running.value)
}
function play(next:RoyalCut,all=false) {
  sound.stop()
  unlockBattleAudio()
  cut.value=next
  replying.value=false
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
  props.voice?.stop()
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
  elapsed.value=Math.min(current.value.length,elapsed.value+Math.min(100,Math.max(0,now-last))/1000)
  last=now
  const {length,sounds}=current.value
  while (soundIndex<sounds.length && elapsed.value>=sounds[soundIndex][0]) {
    const cue=sounds[soundIndex++][1]
    if (audible.value) sound.royal(cue)
  }
  // 画面到点后保留最后一帧，上一句结束才接话，避免慢语速被镜头截断。
  if (cut.value==='entrance' && !replying.value && elapsed.value>=2.83 && !props.voice?.busy.value) {
    replying.value=true
  } else if (elapsed.value>=length && !props.voice?.busy.value) { finish();return }
  if (!quiet.value || previous===0) draw()
  raf=requestAnimationFrame(tick)
}
function resume() {
  cancelAnimationFrame(raf)
  if (!running.value || paused.value || document.hidden || !ready.value) return
  last=performance.now()
  raf=requestAnimationFrame(tick)
}
function pause() {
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
    await Promise.all([hall.decode(),sheet.decode()])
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
  cancelAnimationFrame(raf)
  window.removeEventListener('resize',draw)
  document.removeEventListener('visibilitychange',visibility)
  reduce.removeEventListener('change',motion)
  sound.stop()
})
</script>

<template>
  <section ref="root" class="royalScene" :class="[cut,{paused,idle:!running}]" tabindex="-1"
    role="dialog" aria-modal="true" :aria-label="'空王座 · '+current.name" @keydown="keyboard">
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <div class="shade"></div>
    <div class="sceneBar">
      <button v-if="preview" class="return" @click="emit('back')">‹ 返回演示</button>
      <span v-else>第十层　空王座</span>
      <div>
        <button aria-label="游戏音效" :aria-pressed="audible" @click="toggleAudio">{{ audible?'音效开':'音效关' }}</button>
        <template v-if="running">
          <button @click="pause">{{paused?'继续':'暂停'}}</button>
          <button @click="finish">跳过 <span aria-hidden="true">»</span></button>
        </template>
      </div>
    </div>
    <div v-if="titleVisible" :key="cut" class="royalHeading">
      <div class="sigil" aria-hidden="true">
        <svg viewBox="0 0 64 42" fill="currentColor">
          <path d="M4 10l15 9 3-11 10 12L42 8l3 11 15-9-8 22H12zM13 35h38v3H13zM32 1l5 7-5 7-5-7z"/>
        </svg>
      </div>
      <p>{{current.kicker}}</p>
      <h1>{{current.title}}</h1>
      <div class="engraving" aria-hidden="true"><i></i></div>
    </div>
    <div v-if="quote" class="royalQuote" aria-live="polite">
      <b>{{quote.speaker==='你'?player:quote.speaker}}</b><p>{{quote.words.replaceAll('{姓名}',()=>player)}}</p>
    </div>
    <div v-if="!running" class="royalChoices">
      <button class="playAll" :disabled="!ready" @click="play('entrance',true)">▶　播放全段</button>
      <nav aria-label="单幕演出">
        <button v-for="s in cuts" :key="s" :disabled="!ready" @click="play(s)">{{scenes[s].name}}</button>
      </nav>
    </div>
    <div v-else class="elapsed" aria-hidden="true"><i :style="{transform:'scaleX('+elapsed/current.length+')'}"></i></div>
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
</style>
