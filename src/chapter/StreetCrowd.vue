<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import Art from './Art.vue'
import { useSession } from './session'
import { empty } from './world'

const props=defineProps<{pressed:boolean; camera:{x:number;y:number;n:number};sui?:number}>()
const {run,scene,panel,question,conversation,walking,trail}=useSession()
const width=scene.value.width

// 过路客不写入存档，也不占寻路格。每条路线在连续的空格间往返。
function guest(kind:string,x:number,y:number,length:number,line:string,hue=0,carry='',vertical=false) {
  const start=(y-1)*width+x-1, step=vertical?width:1
  return {kind,start,step,length,line,hue,carry}
}
const routes=[
  guest('ferryman',73,9,6,'飞剑靠右！',170,'sword',true),
  guest('apprentice',53,24,7,'襄阳热面！',-12,'basket'),
  guest('novice',84,14,9,'谁捡了船票？',14,'gear.ticket'),
  guest('glowbug',25,23,6,'花开啦！',100),
  guest('sugarArtist',38,14,7,'谁家剑丢啦？',185),
  guest('lamplighter',60,14,7,'焦边留两块！',305,'bread'),
  guest('jarl',78,19,6,'侦探姐姐！',-10,'',true),
  guest('novice',83,24,8,'微辣！人吃的！',-16,'skewer'),
  guest('granny',43,34,8,'慢着点，小穗。',12,'basket'),
  guest('apprentice',103,34,6,'灯市在南边！',10,'streetLamp'),
  guest('pet',113,13,9,'咕？',35),
  guest('lamplighter',125,38,12,'别吹灭了！',95,'torch',true),
  guest('xiaoman',51,64,8,'又是兔子！',15,'bread'),
  guest('ferryman',124,23,9,'甲板上禁飞！',60,'shield'),
  guest('glowbug',72,43,10,'亮啦！',255,'',true),
  guest('novice',88,63,10,'退信写哪儿？',8,'letter'),
  guest('sugarArtist',20,63,9,'咕叽咕叽。',55),
  guest('lamplighter',67,61,10,'这盏是我的。',160,'bell'),
]
const guests=ref(routes.map((route,i)=>({
  ...route,offset:i%route.length,dir:i%2?1:-1,rest:i%5,moving:false,
})))
const position=(p:typeof guests.value[number])=>p.start+p.step*p.offset
const speaking=ref(-1)
let tick=0
function walk() {
  speaking.value=-1
  if (document.hidden || props.pressed || panel.value || question.value || conversation.value) return
  const g=run.value,s=scene.value,{x,y,n}=props.camera
  const occupied=new Set(guests.value.map(position))
  tick++
  for (const [i,p] of guests.value.entries()) {
    const here=position(p),cx=here%width-x,cy=Math.floor(here/width)-y
    p.moving=false
    if (cx< -1 || cx>n || cy< -1 || cy>n) continue
    if (p.rest>0) {
      p.rest--
      if (tick%6===0 && !walking.value && speaking.value<0 && cx>=1 && cx<n-1 && cy>=2 && cy<n &&
          Math.abs(cx+x-g.pos%width)+Math.abs(cy+y-Math.floor(g.pos/width))<=5) speaking.value=i
      continue
    }
    const next=here+p.step*p.dir
    if (p.offset+p.dir<0 || p.offset+p.dir>=p.length || occupied.has(next) || next===g.pos || next===props.sui ||
        trail.value.includes(next) || !empty(g,s,next) || g.marks['f1:'+next]) {
      p.dir*=-1
      p.rest=1+(i+tick)%3
      continue
    }
    p.offset+=p.dir
    occupied.add(next)
    p.moving=true
    p.rest=(i+tick)%3
  }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let timer:number|undefined
function motion() {
  window.clearInterval(timer)
  speaking.value=-1
  if (!reduced.matches) timer=window.setInterval(walk,930)
}
motion()
reduced.addEventListener('change',motion)
onBeforeUnmount(()=>{
  window.clearInterval(timer)
  reduced.removeEventListener('change',motion)
})
</script>

<template>
  <div class="streetCrowd" aria-hidden="true">
    <div v-for="(p,i) in guests" :key="i" class="passer"
      :class="{strolling:p.moving,passing:run.pos===position(p)||sui===position(p)||trail.includes(position(p))||!empty(run,scene,position(p))}"
      :style="{transform:'translate('+position(p)%width*100+'%,'+Math.floor(position(p)/width)*100+'%)'}">
      <span class="visitor" :style="{scale:p.dir<0?'-1 1':'1'}">
        <Art :kind="p.kind" :frame="p.moving && p.kind!=='pet'?1:0" :style="{filter:'hue-rotate('+p.hue+'deg)'}"/>
        <Art v-if="p.carry" :kind="p.carry" class="parcel"/>
      </span>
      <span v-if="speaking===i && !conversation && !walking && !pressed" class="remark">{{p.line}}</span>
    </div>
  </div>
</template>

<style scoped>
.streetCrowd { position:absolute;inset:0;pointer-events:none;z-index:1 }
.passer { position:absolute;left:0;top:0;width:calc(100% / var(--cols));height:calc(100% / var(--rows)) }
.visitor { position:absolute;inset:-47% -21% 4%;filter:drop-shadow(0 2px 1px #4a281e80);transform-origin:bottom }
.visitor .art { width:100% }
.visitor .parcel { position:absolute;width:52%;bottom:2%;right:-12% }
.passing { opacity:0 }
.passer .remark { bottom:92% }
@media(prefers-reduced-motion:no-preference) {
  .passer { transition:transform .76s linear,opacity .14s }
  .strolling .visitor { animation:fairStep .38s ease-in-out 2 }
}
@keyframes fairStep { 50%{ translate:0 -9%;rotate:4deg } }
</style>
