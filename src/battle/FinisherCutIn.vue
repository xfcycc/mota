<script setup lang="ts">
import { computed } from 'vue'
import Portrait from '../chapter/Portrait.vue'
import { clamp, easeOut } from './motion'

const props=defineProps<{job:number;progress?:number;label?:string}>()
const title=computed(()=>props.label?.split(' · ')??[])
// 进度来自战斗时钟，暂停和切换倍速时立绘、光轨和招式名保持同步。
const motion=computed(()=>{
  const t=props.progress??0
  const open=easeOut(t/.18), close=clamp((t-.71)/.18)**2
  const rush=1-easeOut(t/.24)
  return {
    '--light':['#57ffdb','#d9a1ff','#ccff89','#ffbb61'][props.job],
    '--ink':['#08637a','#6922a0','#0e704b','#9e3029'][props.job],
    '--shade':open-close,
    '--crop':(1-open+close)*50+'%',
    '--slide':(-76*rush+7*t+75*close)+'%',
    '--zoom':1+.12*t,
    '--drift':(-45*t)+'%',
    '--spin':(18*t)+'deg',
    '--strike':clamp((t-.46)/.04),
    '--glint':Math.max(0,1-Math.abs(t-.48)*10),
    '--words':(55*(1-easeOut((t-.08)/.2))-5*t-85*close)+'%',
    '--reveal':clamp((t-.08)/.12),
  }
})
</script>

<template>
  <div class="cut-in" :style="motion" :class="{idle:progress===undefined}" aria-hidden="true">
    <div class="strip">
      <svg class="seal" viewBox="-100 -100 200 200" fill="none" stroke="currentColor">
        <circle r="98"/><circle r="93" stroke-dasharray="1 5" stroke-width="5"/><circle r="86"/>
        <path d="M0 -86 86 0 0 86 -86 0Z M-61 -61H61V61H-61Z"/>
        <path v-for="i in 8" :key="i" :transform="'rotate('+45*i+')'" d="M0 -86 7 -54 0 -25 -7 -54Z"/>
      </svg>
      <svg class="streaks" viewBox="0 0 900 126" preserveAspectRatio="none" fill="currentColor">
        <path v-for="i in 46" :key="i" :opacity=".14+i%5*.09"
          :transform="'translate('+((i*137)%1050-160)+' '+(i*29%126)+')'"
          :d="'M0 0l'+(45+i%7*22)+' -1 34 1Z'"/>
      </svg>
      <div class="closeup">
        <Portrait :kind="'hero'+job" :expression="3"/>
        <Portrait :kind="'hero'+job" :expression="4"/>
        <i class="glint"></i>
      </div>
      <div class="technique">
        <div class="crest">奥 义<template v-if="title[1]"> · {{ title[1] }}</template></div>
        <strong>{{ title[0] }}</strong>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cut-in {
  position:absolute;inset:0;z-index:5;pointer-events:none;
  background:rgb(5 6 22 / calc(var(--shade)*.72));
}
.idle { visibility:hidden }
.strip {
  position:absolute;inset:18% -4%;transform:rotate(-5deg);
  clip-path:inset(var(--crop) 0);
  background:radial-gradient(ellipse 54% 145% at 18% 53%,var(--light),var(--ink) 47%,transparent 95%),
    linear-gradient(165deg,var(--ink),#110e29 72%,var(--ink));
}
.strip::after {
  content:'';position:absolute;inset:var(--crop) 0;
  box-shadow:inset 0 .5cqw #fffddd,inset 0 -.5cqw #fffddd,inset 0 1cqw var(--light),inset 0 -1cqw var(--light),
    inset 0 2cqw 3cqw -1cqw var(--light),inset 0 -2cqw 3cqw -1cqw var(--light);
}
.seal { position:absolute;width:51%;left:44%;top:50%;transform:translateY(-50%) rotate(var(--spin));color:var(--light);opacity:.28 }
.streaks { position:absolute;width:200%;height:100%;transform:translateX(var(--drift));color:var(--light) }
.closeup {
  position:absolute;left:0;top:50%;width:48%;aspect-ratio:1;
  transform:translate(var(--slide),-51%) scale(var(--zoom));filter:drop-shadow(1cqw 0 0 var(--light));
}
.closeup .face { position:absolute;inset:0 }
.closeup .face + .face { opacity:var(--strike) }
.glint {
  position:absolute;top:42%;left:26%;width:63%;height:16%;opacity:var(--glint);background:white;
  clip-path:polygon(0 50%,47% 46%,50% 0,53% 46%,100% 50%,53% 54%,50% 100%,47% 54%);
}
.technique {
  position:absolute;inset:0 9% 0 49%;display:grid;align-content:center;text-align:center;
  transform:translateX(var(--words)) skewX(-9deg);opacity:var(--reveal);
  color:#fff7ce;text-shadow:0 .4cqw .2cqw #100619;
}
.crest { display:flex;align-items:center;gap:2cqw;font:bold 3.5cqw/1.2 system-ui,sans-serif;letter-spacing:.12em;color:var(--light) }
.crest::before,.crest::after {
  content:'';flex:1;height:1.8cqw;background:currentColor;
  clip-path:polygon(0 50%,82% 37%,90% 0,100% 50%,90% 100%,82% 63%);
}
.crest::after { transform:scaleX(-1) }
.technique strong {
  margin-top:1cqw;white-space:nowrap;font:900 9.5cqw/1.15 "STKaiti","Kaiti SC","KaiTi","Songti SC",serif;
  letter-spacing:.04em;-webkit-text-stroke:.16cqw currentColor;
  text-shadow:0 .55cqw #a24b2b,0 .95cqw #17091d,0 0 2cqw #17091d;
}
</style>
