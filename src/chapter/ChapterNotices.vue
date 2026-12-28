<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSession } from './session'
import { fieldSound } from '../battle/audio'
import Portrait from './Portrait.vue'
import type { Profile } from './content/notebook'

const {openingTitle,enterChapter,atTitle,run,roster,conversation,panel,question,royal,toast}=useSession()
const waiting=ref<Profile[]>([])
const visible=ref<Profile[]>([])
// 系统减少动态效果时会全局禁用 CSS 动画，演出结束不能依赖 animationend。
watch(openingTitle,(active,_,cleanup)=>{
  if (!active) return
  const timer=window.setTimeout(enterChapter,3800)
  cleanup(()=>clearTimeout(timer))
})
watch(visible,(people,_,cleanup)=>{
  if (!people.length) return
  const timer=window.setTimeout(()=>{visible.value=[]},3350)
  cleanup(()=>clearTimeout(timer))
})
const blocked=computed(()=>!!(atTitle.value||conversation.value||panel.value||question.value||royal.value||toast.value||run.value.pending||run.value.battle))
// 同一场演出的多个人物共用一张提示。读档不补播，短暂打开界面时保留尚未展示的更新。
watch([run,atTitle,roster],([g,title,people],[old,wasTitle,previous])=>{
  if (g!==old || title || wasTitle==='resume') { waiting.value=[];visible.value=[];return }
  const changed=people.filter(person=>{
    const before=wasTitle?undefined:previous.find(p=>p.id===person.id)
    return !before || person.notes.length>before.notes.length
  })
  if (changed.length) waiting.value=[...waiting.value.filter(p=>!changed.some(c=>c.id===p.id)),...changed]
})
watch([blocked,waiting,visible],([busy,queue,show],_,cleanup)=>{
  if (busy) { if (show.length) visible.value=[];return }
  if (show.length || !queue.length) return
  const timer=window.setTimeout(()=>{
    visible.value=waiting.value
    waiting.value=[]
    fieldSound('note')
  },230)
  cleanup(()=>clearTimeout(timer))
})
</script>

<template>
  <button v-if="openingTitle" class="chapterCurtain" aria-label="第一章 杀死剑仙的第一堂课，点击跳过"
    @click.stop="enterChapter">
    <small>第 一 章</small>
    <strong>杀死剑仙的第一堂课</strong>
    <span>余 烬 王 国</span>
  </button>
  <div v-if="visible.length && !blocked" class="inkNotice" role="status">
    <div class="faces"><Portrait v-for="p in visible.slice(0,3)" :key="p.id" :kind="p.icon" :expression="0"/></div>
    <div><small>侦探手记　◆　{{visible.some(p=>p.notes.length)?'人物更新':'新相识'}}</small>
      <strong>{{visible.slice(0,3).map(p=>p.name).join(' · ')}}{{visible.length>3?' 等'+visible.length+'人':''}}</strong>
      <span v-if="visible.length===1">{{visible[0].notes.at(-1)?.title??visible[0].group}}</span>
    </div>
  </div>
</template>

<style scoped>
.chapterCurtain { position:fixed;inset:0;z-index:1000;width:100%;height:100%;display:grid;place-content:center;justify-items:center;gap:clamp(16px,4vh,36px);border:0;border-radius:0;padding:0;color:#ffdfa0;background:radial-gradient(ellipse at 50% 54%,#44291d 0%,#171522 44%,#070a13 85%);font-family:"Songti SC",STSong,serif;animation:curtain 3.8s both }
.chapterCurtain strong { font-size:clamp(25px,8.5vw,102px);letter-spacing:.065em;text-shadow:0 0 32px #f29b5077,0 4px #24161a;animation:reveal 3.7s both;white-space:nowrap }
.chapterCurtain small,.chapterCurtain span { font-size:clamp(15px,2vw,25px);letter-spacing:.32em;color:#f1c484;display:flex;align-items:center;gap:18px }
.chapterCurtain small:before,.chapterCurtain small:after { content:"";width:16vw;height:1px;background:linear-gradient(90deg,transparent,#d6a664) }
.chapterCurtain small:after { transform:rotate(180deg) }
.inkNotice { pointer-events:none;position:fixed;z-index:25;top:max(9vh,58px);left:50%;width:max-content;max-width:98vw;display:flex;align-items:center;gap:16px;color:#fff0cf;padding:12px clamp(20px,5vw,74px);background:linear-gradient(90deg,transparent,#101526f5 12%,#22263afc 52%,#101526f5 88%,transparent);border-block:1px solid;border-image:linear-gradient(90deg,transparent,#f8c572,transparent) 1;animation:write 3.35s both }
.inkNotice strong,.inkNotice span { display:block }
.inkNotice small { color:var(--gold);font-size:12px;letter-spacing:.12em }
.inkNotice strong { font-size:clamp(15px,3.8vw,20px);margin:3px 0 }
.inkNotice span { font-size:13px;color:#ded2be }
.faces { display:flex;padding-left:12px }
.faces>* { width:clamp(36px,10vw,52px);margin-left:-12px;border-radius:50%;background-color:#292838;box-shadow:0 0 0 1px #daa866;image-rendering:pixelated }
@keyframes curtain { 0%{opacity:0} 14%,78%{opacity:1} 100%{opacity:0} }
@keyframes reveal { 0%,10%{opacity:0;transform:scale(.89)} 34%,100%{opacity:1} 100%{transform:scale(1.025)} }
@keyframes write { 0%{opacity:0;transform:translate(-50%,9px)} 16%,77%{opacity:1;transform:translate(-50%,0)} 100%{opacity:0;transform:translate(-50%,-6px)} }
@media(prefers-reduced-motion:reduce){.inkNotice{transform:translateX(-50%)}}
</style>
