<script setup lang="ts">
import { computed } from 'vue'
import { useSession } from './session'
import studio from './art/detective-studio.webp'
import lettering from './art/ember-title.svg'

const { atTitle,run,begin,open }=useSession()
const action=computed(()=>atTitle.value==='resume'?'继续调查':'开始游戏')
const hasHistory=computed(()=>run.value.storyLog.length>0)
</script>

<template>
  <main class="studio" aria-label="侦探工作室">
    <div class="room" aria-hidden="true">
      <img :src="studio" alt="" fetchpriority="high" draggable="false"/>
      <i class="lamp"></i>
      <i class="beacon"></i>
      <svg class="steam" viewBox="0 0 54 94" fill="none" stroke="#ffe2bc" stroke-linecap="round">
        <path d="M23 90C9 67 48 54 29 34S21 11 25 4" stroke-width="4"/>
        <path d="M32 78C54 53 28 52 40 25" stroke-width="2"/>
      </svg>
      <!-- 点击区域使用原画坐标；实际操作与键盘焦点都归下方的菜单按钮。 -->
      <label v-if="hasHistory" for="studio-case" class="boardSpot"></label>
      <label for="studio-archives" class="bookSpot"></label>
      <label for="studio-play" class="letterSpot"></label>
    </div>
    <h1 class="caseTitle"><img :src="lettering" alt="异常侦探见闻录" draggable="false"/></h1>
    <nav aria-label="主菜单" :class="{hasHistory}">
      <button id="studio-play" class="accept" :aria-label="action" @click="begin">
        <span class="seal" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
            <circle cx="13" cy="13" r="8.5"/><path d="M19 19 28 28M8 13q0-4 5-5"/>
          </svg>
        </span>
        {{ action }}
        <i aria-hidden="true"></i>
      </button>
      <button v-if="hasHistory" id="studio-case" class="files" aria-label="案卷回顾" @click="open('chronicle')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 18V5h8l2 3h10v10q0 2-2 2H4q-2 0-2-2ZM7 12h10M7 16h6"/>
        </svg>
        案卷回顾
      </button>
      <button id="studio-archives" class="notes" aria-label="读取存档" @click="open('archives')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 6C9 4 6 4 2 5v14q6-1.6 10 1 4-2.6 10-1V5Q16 3.5 12 6v14M16 5v7l1.5-1.4L19 12V5"/>
        </svg>
        读取存档
      </button>
      <button class="options" @click="open('settings')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="3.4"/>
          <path d="m10 2 4 0 .7 2.6 2.1.9 2.3-1.1 2.1 3.5-1.9 1.9v4.4l1.9 1.9-2.1 3.5-2.3-1.1-2.1.9L14 22h-4l-.7-2.6-2.1-.9-2.3 1.1-2.1-3.5 1.9-1.9V9.8L2.8 7.9l2.1-3.5 2.3 1.1 2.1-.9Z"/>
        </svg>
        游戏设置
      </button>
    </nav>
  </main>
</template>

<style scoped>
.studio {
  position:relative;isolation:isolate;overflow:hidden;height:100svh;height:100dvh;min-height:300px;
  background:#160f1b;color:#fff0ce;font-family:"Songti SC","STSong","SimSun",serif;
  --edge:max(3vw,env(safe-area-inset-left));--bottom:max(3.8svh,env(safe-area-inset-bottom));
  --paper:#ffe2a1;--ink:#311421;user-select:none
}
/* 灯、窗和茶杯跟随同一个画框裁切。宽屏优先保留桌面上的物证。 */
.room {
  position:absolute;z-index:-3;width:clamp(155dvh,100%,212dvh);aspect-ratio:1672/941;
  left:50%;top:72%;transform:translate(-50%,-72%);pointer-events:none
}
.room img,.caseTitle img { display:block;width:100% }
.room i { position:absolute;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%) }
.lamp { left:10%;top:73%;width:18%;background:radial-gradient(closest-side,#fff69caa,#ffab3552 40%,transparent);opacity:.55 }
.beacon { left:77.4%;top:12.7%;width:5.2%;background:radial-gradient(closest-side,#fffbd7,#f9c76666 26%,transparent);opacity:.6 }
.steam { position:absolute;left:16.7%;top:56%;width:3.25%;opacity:0 }
.studio::before,.studio::after {
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none
}
.studio::before { background:radial-gradient(ellipse 40% 52% at 13% 14%,#140c19ed,#1c0c1bb5 45%,transparent 80%) }
.studio::after { background:linear-gradient(transparent 67%,#190e1b33 79%,#160e1bcc 92%,#100c18f5) }
.caseTitle {
  width:37%;position:absolute;left:var(--edge);top:max(8svh,env(safe-area-inset-top));
  transform:rotate(-3deg);pointer-events:none;filter:drop-shadow(0 3px 4px #21080cbd)
}
nav {
  position:absolute;inset:0;display:grid;align-content:end;align-items:center;pointer-events:none;
  grid-template-columns:1fr auto 1fr;padding:0 var(--edge) var(--bottom)
}
button {
  position:relative;display:flex;align-items:center;justify-content:center;gap:.55em;min-height:44px;pointer-events:auto;
  justify-self:center;white-space:nowrap;letter-spacing:.12em;font-size:clamp(15px,1.48vw,30px);
  text-shadow:0 1px 4px #140818,0 0 .55em #160913;transition:color .2s,transform .2s
}
button>svg { width:1.13em;fill:none;stroke:var(--paper);stroke-linejoin:round;stroke-linecap:round;stroke-width:1.6 }
button:focus-visible { outline:2px solid #ffde98;outline-offset:5px }
.accept {
  grid-column:2;grid-row:1;isolation:isolate;gap:.8em;font-size:clamp(20px,2.02vw,39px);letter-spacing:.16em;
  padding:.28em 1.35em .28em .55em;color:var(--ink);text-shadow:0 1px #fff6d2;
  background:linear-gradient(105deg,#e4af68,#fff2c3 40%,#f8d99c 80%,#d8a863);
  border:1px solid #ffe5a4;border-radius:4px;box-shadow:inset 0 0 0 3px #ebc07c,inset 0 0 0 4px #ae713c,0 4px 12px #0f091dbd
}
.seal {
  flex:none;display:grid;place-items:center;width:1.83em;aspect-ratio:1;
  border-radius:48% 52% 46% 51%;background:radial-gradient(#b33522 35%,#7b1916 59%,#ea6543 63%,#861b16 72%);
  color:#ffdfa0;box-shadow:0 2px 3px #66230ab3;transform:rotate(-9deg)
}
.seal svg { width:62% }
.accept i { width:.34em;height:.34em;transform:rotate(45deg);background:#8b4424;box-shadow:0 0 0 2px #f5d697,0 0 0 3px #ae713c }
.notes { grid-column:1;grid-row:1 }
.options { grid-column:3;grid-row:1 }
.files {
  position:absolute;left:calc(var(--edge) + 18.5%);top:24svh;translate:-50% 0;
  font-size:clamp(14px,1.25vw,27px);padding:0 1.6em;
  background:linear-gradient(90deg,transparent,#200f1ce0 16%,#200f1ce0 84%,transparent)
}
.room label { position:absolute;cursor:pointer;pointer-events:auto;touch-action:manipulation }
.boardSpot { inset:3% 69% 63% 1% }
.bookSpot { inset:76% 67% 7% 12% }
.letterSpot { inset:73% 21% 13% 39% }
@media (hover:hover) {
  button:hover,.studio:has(.boardSpot:hover) .files,.studio:has(.bookSpot:hover) .notes { color:#ffda83;transform:translateY(-2px) }
  .accept:hover,.studio:has(.letterSpot:hover) .accept { color:#771e17;box-shadow:inset 0 0 0 3px #ffe8aa,inset 0 0 0 4px #b36532,0 0 18px #ffbb5677 }
}
@media (min-aspect-ratio:2/1) {
  .room { mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent) }
  .caseTitle { width:68svh }
  .files { left:calc(var(--edge) + 34svh) }
}
@media (max-aspect-ratio:16/9) {
  .room { top:0;transform:translateX(-50%);mask-image:linear-gradient(#000 92%,transparent) }
}
@media (max-aspect-ratio:7/5) {
  .room { left:55%;transform:translateX(-55%) }
}
@media (max-aspect-ratio:11/10) {
  .studio { min-height:510px;--bottom:max(3svh,env(safe-area-inset-bottom)) }
  .room {
    width:clamp(116%,125dvh,216%);left:61%;top:50%;transform:translate(-61%,-50%);
    mask-image:linear-gradient(transparent,#000 16%,#000 84%,transparent)
  }
  .studio::before { background:linear-gradient(#170f19cc,transparent 34%,transparent 68%,#160d1b 91%) }
  .caseTitle { left:50%;translate:-50% 0;top:max(6svh,env(safe-area-inset-top));width:min(86%,70svh) }
  nav { grid-template-columns:repeat(2,1fr);row-gap:1.6svh;padding-inline:6vw }
  nav.hasHistory { grid-template-columns:repeat(3,1fr);padding-inline:2vw }
  .accept { grid-row:1;grid-column:1/-1;font-size:clamp(20px,3.1svh,32px) }
  .options { grid-column:-2 }
  .files,.notes,.options {
    grid-row:2;position:relative;top:auto;left:auto;translate:none;background:none;padding:0;
    font-size:clamp(13px,3.6vw,21px);letter-spacing:.04em;gap:.36em
  }
  .files { grid-column:2 }
  .boardSpot,.bookSpot { display:none }
}
@media (max-height:500px) and (min-aspect-ratio:11/10) {
  .caseTitle { top:max(5svh,env(safe-area-inset-top)) }
  .files { top:21% }
  .accept { font-size:18px }
  .studio { --bottom:max(2svh,env(safe-area-inset-bottom)) }
}
@media (prefers-reduced-motion:no-preference) {
  .lamp { animation:lamplight 5.8s ease-in-out infinite alternate }
  .beacon { animation:lamplight 8.2s ease-in-out infinite alternate-reverse }
  .steam { animation:tea 6.4s ease-in-out infinite }
  .studio[inert] .room>* { animation-play-state:paused }
}
@keyframes lamplight { from { opacity:.22 } to { opacity:.75 } }
@keyframes tea {
  0% { opacity:0;transform:translateY(12%) }
  44% { opacity:.24;transform:translate(5%,-4%) }
  100% { opacity:0;transform:translate(-9%,-30%) }
}
</style>
