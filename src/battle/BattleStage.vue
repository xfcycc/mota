<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { audible, sound, toggleAudio } from './audio'
import { drawEffects, width, height } from './effects'
import { forceful, impactCue, pose, sequence, target, type Beat, type Side } from './motion'
import { drawHero } from './hero'
import FinisherCutIn from './FinisherCutIn.vue'
import Art from '../chapter/Art.vue'
import { skillIcon } from '../chapter/icons'
import actions from '../chapter/art/heroines.webp'
import hits from './impacts.webp'

const props = withDefaults(defineProps<{speed?: number, pixel?: boolean, paused?:boolean, job?:number, defeated?:boolean}>(), { speed:1 })
const emit = defineEmits<{ impact:[beat:Beat]; windup:[beat:Beat] }>()
const canvas = ref<HTMLCanvasElement>()
const actor = ref<HTMLCanvasElement>()
const atlas = new Image()
const lights = new Image()
const loaded = ref(false)
const caption = shallowRef<Beat>()
const cutIn = ref<number>()
const sides = ['hero','foe'] as const
const bodies: Partial<Record<Side, HTMLElement>> = {}
const frame = ref({hero:0,foe:0})
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
let request = 0
let finish: ((done:boolean)=>void) | undefined

function paintActor(moment?:ReturnType<typeof sequence>[number],time=0) {
  const c=actor.value?.getContext('2d')
  if (!c || props.job===undefined || !loaded.value) return
  c.setTransform(2,0,0,2,0,0)
  c.clearRect(0,0,width,height)
  drawHero(c,atlas,props.job,reduced.matches?undefined:moment,time)
  return c
}

function reset() {
  cancelAnimationFrame(request)
  for (const side of sides) {
    bodies[side]?.removeAttribute('style')
    bodies[side]?.parentElement?.style.removeProperty('--step')
  }
  frame.value = {hero:0,foe:0}
  paintActor()
  caption.value = undefined
  cutIn.value = undefined
  canvas.value?.getContext('2d')?.clearRect(0,0,width,height)
}
function stop() {
  reset()
  if (finish) sound.stop()
  finish?.(false)
  finish = undefined
}

// 重施陨石等到释放，连斩和飞弹只在第一段切入。
function hasCutIn(b?:Beat) {
  return b?.side==='hero' && b.skill==='X' && b.part===1 && props.job!==undefined && !reduced.matches
}

/** 单一播放时钟。命中帧才播声音、更新血条，跳过或换场不会再次执行战斗逻辑。 */
function play(beats: Beat[]): Promise<boolean> {
  if (finish) stop()
  const moments = sequence(beats)
  const ctx = canvas.value?.getContext('2d')
  if (!moments.length || !ctx) return Promise.resolve(true)
  const scale = props.pixel ? .6 : props.job===undefined ? 2 : 1.5
  ctx.canvas.width = Math.round(width*scale)
  ctx.canvas.height = Math.round(height*scale)
  ctx.setTransform(ctx.canvas.width/width,0,0,ctx.canvas.height/height,0,0)
  let elapsed = 0, last = performance.now(), index = 0, struck = false
  return new Promise(resolve => {
    finish = resolve
    const tick=(now:number) => {
      if (props.paused || document.hidden) {
        last=now
        request=requestAnimationFrame(tick)
        return
      }
      // 切回前台或掉帧时保留出招次序，避免积压的声音同时播放。
      const dt = Math.min(48, Math.max(0, now-last))
      last = now
      const m = moments[index]
      const b = m.beat
      let startWindup=caption.value!==b
      if (startWindup) {
        caption.value = b
        emit('windup',b)
        if (hasCutIn(b)) {
          cutIn.value=0
          if (audible.value) sound.finisher(props.speed)
        }
      }
      if (cutIn.value!==undefined) {
        // 横幅期间只走完前半段蓄势，中间最慢。退场后留出完整的突进和命中。
        const t=Math.min(1,cutIn.value+dt*Math.sqrt(props.speed)/960)
        const wind=.48*(t+.13*Math.sin(2*Math.PI*t))
        elapsed=m.start+(m.hit-m.start)*wind
        startWindup=t===1
        cutIn.value=t<1?t:undefined
      } else {
        elapsed+=dt*props.speed
        // 高倍速下上一段的末帧不能提前画出奥义的弹道。
        if (elapsed>m.end && hasCutIn(moments[index+1]?.beat)) elapsed=m.end
      }
      if (startWindup && audible.value && b.label!=='灼烧') {
        sound.windup(b.cue,(m.hit-elapsed)/props.speed,{side:b.side,part:b.part})
      }
      if (!struck && elapsed>=m.hit) {
        struck = true
        const side = b.guarded || b.missed ? target(b) : b.side
        if (audible.value) sound.play(impactCue(b), {
          side,critical:b.critical,speed:props.speed,part:b.part,label:b.label,job:props.job,skill:b.skill,
        })
        emit('impact', b)
      }
      for (const side of sides) {
        if (side==='hero' && props.job!==undefined && loaded.value) continue
        const body = bodies[side]!
        const p = pose(m, elapsed, side)
        const d = side==='hero'?1:-1
        frame.value[side] = reduced.matches ? 0 : side==='foe' && p.flash>0 && !b.guarded ? 4 : p.frame
        body.style.transform = reduced.matches ? '' : 'translate('+p.x*d+'%,'+p.y+'%) rotate('+p.tilt*d+'deg)'
        body.parentElement!.style.setProperty('--step',reduced.matches?'0%':p.x*d+'%')
        body.style.filter = p.flash && !reduced.matches ? 'brightness('+(1+p.flash)+')' : ''
        body.style.zIndex = b.side===side?'2':'1'
      }
      const character=paintActor(m,elapsed)
      drawEffects(ctx,moments,elapsed,reduced.matches,props.job,lights,character)
      if (elapsed>=m.end && struck) {
        index++
        struck = false
        if (index===moments.length) {
          reset()
          finish = undefined
          resolve(true)
          return
        }
      }
      request = requestAnimationFrame(tick)
    }
    tick(last)
  })
}

watch(()=>props.paused,paused=>{ if (paused) sound.stop() })
watch(()=>props.job,()=>paintActor(),{flush:'post'})
onMounted(()=>{
  if (props.job!==undefined) {
    atlas.onload=()=>{loaded.value=true;paintActor()}
    atlas.src=actions
    lights.src=hits
  }
})
onUnmounted(()=>{
  atlas.onload=null
  stop()
})
defineExpose({play,stop})
</script>

<template>
  <div class="combat-stage" :class="{ blocky:pixel,chapter:job!==undefined,paused }">
    <div v-for="side in sides" :key="side" v-show="side!=='hero'||!loaded" :class="['place',side]">
      <div class="body" :ref="el=>{bodies[side]=el as HTMLElement}">
        <slot :name="side" :frame="frame[side]"/>
      </div>
    </div>
    <canvas v-if="job!==undefined" ref="actor" :width="width*2" :height="height*2" class="combat-actor" :class="{defeated}" aria-hidden="true"></canvas>
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <FinisherCutIn v-if="job!==undefined" :job="job" :progress="cutIn" :label="caption?.label"/>
    <div v-if="caption && cutIn===undefined" class="move-title" :class="{enemy:caption.side==='foe',strong:forceful(caption.cue)}">
      <Art v-if="job!==undefined && caption.skill" :kind="skillIcon(job,caption.skill)"/>
      {{ caption.label }}<span v-if="(caption.part??0)>1"> ×{{ caption.part }}</span>
    </div>
    <button class="combat-volume" type="button" :aria-pressed="audible" aria-label="游戏音效" :title="audible?'关闭音效':'打开音效'" @click="toggleAudio">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor"/>
        <path v-if="audible" d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>
        <path v-else d="M16 9L22 15M22 9L16 15"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.combat-stage{
  position:relative;isolation:isolate;aspect-ratio:424/200;overflow:hidden;container-type:inline-size;
  background:#ace3fc url(../chapter/art/sky.webp) center bottom/cover no-repeat;
  border-radius:var(--round,14px);box-shadow:inset 0 0 0 2px #34597a66;
}
.combat-stage::before{content:"";position:absolute;inset:0;background:linear-gradient(#daf3ff33,#f8fff43d 72%,#deed7b57 83%,#6dab4166)}
.place{position:absolute;top:37%;width:23.585%;aspect-ratio:1;pointer-events:none}
.place.hero{left:12.736%}.place.foe{right:12.736%}
.place:before{content:"";position:absolute;bottom:-3%;left:calc(5% + var(--step,0%));width:90%;height:14%;border-radius:50%;background:#40283e52;filter:blur(2px)}
.body{position:absolute;inset:0;transform-origin:50% 85%}
.body :deep(> *){display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 1px #39234350)}
.combat-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.combat-stage .combat-actor{z-index:2;transition:opacity .23s}
.combat-actor.defeated{opacity:.18}
.move-title,.combat-volume{position:absolute;z-index:4;top:5%;color:#fffef1;box-shadow:0 2px #1d315b52;border:1.5px solid #ffffefdf}
.move-title{left:50%;transform:translateX(-50%);background:#135578ed;border-radius:20px;padding:1% 4%;
  white-space:nowrap;font:900 clamp(12px,3.9cqw,19px)/1.2 system-ui,sans-serif;letter-spacing:.06em}
.move-title.enemy{background:#8f3840eb}.move-title.strong{color:#fff5a6;background:#9c4016;border-color:#ffe370}
.combat-volume{display:grid;place-items:center;right:2.5%;width:clamp(31px,8cqw,40px);aspect-ratio:1;
  border-radius:50%;background:#1b4069d4;cursor:pointer;padding:0}
.combat-volume[aria-pressed=false]{background:#455061bf}
.blocky{background:linear-gradient(#85c8ff 45%,#c6ebff 45% 68%,#a2cf60 68% 72%,#c2ea79 72% 90%,#a4d861 90%)}
.blocky canvas{image-rendering:pixelated}
.blocky .move-title,.blocky .combat-volume{border-radius:2px}
.chapter {
  background:#211e38 var(--landscape) center 66%/cover no-repeat;
  border-radius:3px;box-shadow:0 0 0 2px #111628,0 0 0 3px #765b44
}
.chapter::before { background:linear-gradient(#0d102354,#2125391a 45%,#17102120 88%,#110e206b) }
.chapter::after {
  position:absolute;pointer-events:none;inset:0;content:"";box-shadow:inset 0 0 16px #0d102370;
  background:radial-gradient(ellipse at 50% 67%,transparent 46%,#18102742 100%)
}
.chapter .place:before { bottom:-1%;background:#20132278;filter:none;height:9%;width:72%;left:calc(14% + var(--step,0%)) }
.chapter .body :deep(> *) { filter:drop-shadow(0 2px 0 #341c3366) }
.chapter .combat-volume { border-radius:4px;background:#171d34db;border-color:#cdab6f }
.chapter .move-title {
  padding:1.1% 5%;border-radius:3px;background:linear-gradient(90deg,#173c4dec,#214e5c,#173c4dec);
  box-shadow:0 2px 0 #0e1327,0 0 0 1px #171629;color:#fffbdf;border:1px solid #95e7ce;
  font-size:clamp(12px,3cqw,19px);letter-spacing:.03em;max-width:72%;overflow:hidden;text-overflow:ellipsis
}
.chapter .move-title.enemy { background:#652335ef;border-color:#ffab89 }
.chapter .move-title.strong { background:#53234cec;border-color:#ffca69;color:#ffeb9d }
.chapter .move-title span { color:var(--gold);font-variant-numeric:tabular-nums }
.chapter .move-title .art { width:1.35em;margin-right:.15em;vertical-align:-.32em }
@media (prefers-reduced-motion:no-preference) {
  .chapter .place.foe .body :deep(.art:not(.defeated)) { animation:foeIdle 3s ease-in-out infinite }
  .chapter.paused .place.foe .body :deep(.art:not(.defeated)) { animation-play-state:paused }
}
@keyframes foeIdle { 50%{transform:translateY(-2%)} }
</style>
