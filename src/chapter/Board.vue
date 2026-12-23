<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Art from './Art.vue'
import MapObject from './MapObject.vue'
import { useResidentMotion } from './residentMotion'
import FieldSpeech from './FieldSpeech.vue'
import { useSession } from './session'
import { speakerArt } from './conversation'
import { siteKey, isEnemy, sites, type Site } from './content/tower'
import { mentorKeys } from './content/jobs'
import { residentSite, tour } from './content/outings'
import { lessonAt } from './content/lessons'
import { training } from './quests'
import { adjacent, bottleAmount, empty, hidden, isBottle, siteHere, threats } from './world'
import { mapTitle, shortName } from './residents'
import { enemyRank, fieldArt, siteArt } from './visuals'
import { jobIcon } from './icons'
import { enemyStats } from './combat'

const {
  run,scene,walking,trail,focus,selected,local,objective,select,act,describe,mark,prefs,open,
  clearMotion,scouting,toggleScouting,roadside,mapLabels,toast,levelNotice,conversation,speaking,
}=useSession()
const prologue=computed(()=>!!conversation.value && scene.value.key==='hall' && !run.value.steps && !focus.value && run.value.job===null)
const voice=computed(()=>{
  const line=speaking.value??roadside.value[0]
  if (!line) return ''
  return line.speaker==='你'?'player':speakerArt(line,run.value.job).replace(/^tutor/,'master')
})
const reaction=computed(()=>['···','♪','?','···','!','…','…','…'][speaking.value?.expression??0])
const remarks:Record<string,string>={
  clerk:'这边！',grill:'小焦边！',baker:'出炉啦！',smith:'叮，当。',herbalist:'闻闻看？',
  xiaoman:'再演一遍！',jarl:'看剑！',porter:'借过！',postman:'来信啦！',angler:'嘘……',granny:'慢点呀。',
}
/** 上一格站着同伴时，把气泡挪到身侧，保留两个人的脸。 */
function bubblePosition(pos:number) {
  const s=scene.value, above=pos-s.width
  if (above!==run.value.pos && !siteHere(run.value,s,above)) return ''
  const left=pos%s.width>0 && pos-1!==run.value.pos && !siteHere(run.value,s,pos-1)
  return left?'asideLeft':'asideRight'
}
// 图集中的招式沿用战斗的光效，信物课按职业展示代表动作。
const lessonFrames:Record<string,number[]>={
  C:[19,22,24,12],D:[18,21,25,29],Y:[17,23,26,31],
}
const demonstration=computed(()=>{
  const demo=conversation.value?.demo
  if (!demo) return
  const n=(demo.skill && lessonFrames[demo.skill] || [19,4,24,31])[demo.job]
  return {backgroundPosition:n%4*100/3+'% '+Math.floor(n/4)*100/7+'%'}
})
const terrain=import.meta.glob<string>('./art/maps/*.webp',{eager:true,import:'default'})
const facing=ref(0)
function turn(delta:number) {
  facing.value=delta===-1?1:delta===1?2:delta<0?3:0
}
// 提交移动后按脚步转向，走近物件时在拾取或开战前朝向目标。
watch([scene,()=>run.value.pos],([s,to],[prev,from])=>{
  if (s!==prev || !adjacent(s,from,to)) { facing.value=0;return }
  turn(to-from)
})
watch(local,near=>{
  if (near && selected.value && selected.value.pos!==run.value.pos) turn(selected.value.pos-run.value.pos)
},{flush:'sync'})
const stepping=computed(()=>walking.value && run.value.steps%2===1)
const noviceStride=computed(()=>run.value.job===null && walking.value && (facing.value===1 || facing.value===2))
const playerFrame=computed(()=>facing.value+(run.value.job!==null && stepping.value?4:0))
const hover=ref<Site>()
const pressed=ref(false)
const mobile=ref(typeof window!=='undefined' && window.innerWidth<700)
const camera=computed(()=>{
  const { width:w,height:h }=scene.value
  const n=scene.value.key==='f1' ? mobile.value?11:13 : Math.max(w,h)
  const x=Math.max(0,Math.min(w-n,run.value.pos%w-Math.floor(n/2)))
  const y=Math.max(0,Math.min(h-n,Math.floor(run.value.pos/w)-Math.floor(n/2)))
  return { n,x,y,w,h }
})
const {gesture,stride}=useResidentMotion(hover,pressed,p=>{
  const {x,y,n,w}=camera.value
  return p%w>=x && p%w<x+n && Math.floor(p/w)>=y && Math.floor(p/w)<y+n
})
const mapStyle=computed(()=>{
  const {n,w,h,x,y}=camera.value
  if (conversation.value) {
    const player=run.value.pos
    const other=selected.value?.pos??player
    return {
      '--cols':w,'--rows':h,'--camera-x':(player%w+other%w+1)/2,
      '--camera-y':(Math.floor(player/w)+Math.floor(other/w)+1)/2,
      backgroundImage:'url('+terrain['./art/maps/'+scene.value.key+'.webp']+')',
    }
  }
  return {
    width:w/n*100+'%',height:h/n*100+'%',
    left:w<n?(n-w)*50/n+'%':'0',
    top:h<n?(n-h)*50/n+'%':'0',
    transform:'translate('+(-x/w*100)+'%,'+(-y/h*100)+'%)',
    '--cols':w,'--rows':h,
    backgroundImage:'url('+terrain['./art/maps/'+scene.value.key+'.webp']+')',
  }
})
const playerStyle=computed(()=>{
  const p=run.value.pos,w=scene.value.width
  return {transform:'translate('+(p%w*100)+'%,'+Math.floor(p/w)*100+'%)'}
})
const danger=computed(()=>threats(run.value,scene.value))
const underfoot=computed(()=>{
  const o=siteHere(run.value,scene.value,run.value.pos)
  return o && isBottle(o) && !walking.value ? o : undefined
})
const hasEnemies=computed(()=>scene.value.sites.some(o=>isEnemy(o) && !run.value.removed[o.id]))
/** 大地图只给出所选目标的方向，不代替点选或移动。 */
const bearing=computed(()=>{
  if (run.value.scene!=='f1') return ''
  const {w,x,y,n}=camera.value
  const k=objective.value.targets[0]
  const entrances:Record<string,string>={hall:'G',bake:'B',inn:'I',shop:'F',home:'P'}
  const destination=residentSite(run.value,k)
  const inside=entrances[destination?.scene]
  const o=selected.value ?? (inside ? sites['f1.'+inside] : destination)
  if (!o || o.scene!=='f1' || hidden(run.value,o) || run.value.removed[o.id]) return ''
  const col=o.pos%w, row=Math.floor(o.pos/w)
  const ew=col<x?'西':col>=x+n?'东':''
  const ns=row<y?'北':row>=y+n?'南':''
  if (!ew && !ns) return ''
  return (ew+ns)+'方 · '+mapTitle(run.value,o)
})
const first=computed(()=>run.value.job===null)
// 主街的大建筑占用原有墙格。点建筑和门牌都走向同一个入口，通行规则仍只看入口。
function buildingDoor(x:number,y:number) {
  if (y<=1 && x>=11 && x<=13) return sites['f1.U']
  if (y>=1 && y<=5 && x>=3 && x<=7) return sites['f1.P']
  if (x>=3 && x<=6) {
    if (y>=8 && y<=11) return sites['f1.B']
    if (y>=14 && y<=17) return sites['f1.I']
  }
  if (x>=18 && x<=22 && y>=7 && y<=10) return sites['f1.F']
  if (x>=18 && x<=20 && y>=11 && y<=12) return sites['f1.H']
  if (x>=10 && x<=14 && y>=19 && y<=23) return sites['f1.G']
}
const cells=computed(()=>{
  const g=run.value, s=scene.value, {n,w,h,x,y}=camera.value
  const teacher=s.floor===1 && g.job!==null && training(g).ready.length
    ? (s.key==='f1' && tour(g)[g.job].entrance) || mentorKeys[g.job] : null
  const list=[]
  const margin=conversation.value?5:1
  for (let r=Math.max(0,y-margin);r<Math.min(h,y+n+margin);r++) {
    for (let col=Math.max(0,x-margin);col<Math.min(w,x+n+margin);col++) {
      const p=r*w+col, o=siteHere(g,s,p), t=s.tiles[p], wall=t==='#'
      const door=wall && s.key==='f1'?buildingDoor(col,r):undefined
      const k=o?siteKey(o):''
      const masked=o && hidden(g,o)
      const objectiveHere=!masked && !!o && objective.value.targets.includes(k) && (!mentorKeys.includes(k) || g.flags[k])
      const boss=o?.kind==='boss'||o?.kind==='elite'||o?.role==='chief'
      const source=s.at.get(p)
      // 首领在结算时已经离场。对白中的跪姿仅作演出，不重新占格或恢复交互。
      const kneeling=!!conversation.value && g.pending==='throne' && source===sites['f10.B']
      const chest=source?.kind==='chest'?source:undefined
      const art=o?fieldArt(g,o):chest?'emptyChest':''
      const active=!!k && gesture.value===k
      const step=active?stride.value:0
      const mentorNear=mentorKeys.includes(k) && adjacent(s,g.pos,p)
      const demo=conversation.value?.demo
      const teaching=demo && art==='master'+demo.job
      const pose=teaching?3:mentorNear && g.pos===p-w?9:mentorNear && Math.abs(g.pos-p)===1?11:0
      const speaker=kneeling ? voice.value==='foe.throne' :
        voice.value===art && !!o && (o.kind==='npc' || !!conversation.value && k===focus.value)
      const aside=active && !step && !conversation.value && !roadside.value.length && !hover.value && !focus.value
      const hazard=prefs.danger?danger.value.find(d=>d.cells.includes(p)):undefined
      const bottle=o && isBottle(o)
      const tag=bottle ? '+'+bottleAmount(o) : o && !masked ? shortName(g,o) : ''
      const focusPoint=selected.value
      const candidate=!!focusPoint && !o && empty(g,s,p) && adjacent(s,p,focusPoint.pos)
      const book=o?.kind==='skill' && g.job!==null?lessonAt(g.job,k):undefined
      const safeTitle=masked || (door && hidden(g,door))?'旧墙':book?.name ?? (o?mapTitle(g,o):door?.title) ?? (wall?'墙':t==='~'?'水池':'空地')
      const title=bottle ? (g.pos===p?'脚下血瓶':safeTitle)+tag : g.pos===p?'你的位置':safeTitle
      list.push({
        pos:p, o, art, tag, hazard, title, key:k, marked:g.marks[s.key+':'+p], objectiveHere, teaching:k===teacher,
        chest,door,hit:door?.pos??p,frame:active?(step?1:2):pose,style:{gridColumn:col+1,gridRow:r+1},
        bubble:speaker?reaction.value:aside?remarks[art]:undefined,lesson:teaching,kneeling,
        label:title+'，第'+(col+1)+'列第'+(r+1)+'行'+(o?.role?'，'+enemyRank(o):''),
        classes:[o?.kind,o?.role, {
          toRight:step>0,toLeft:step<0,gesture:active && !step,facade:!!door,
          faceLeft:!active && g.pos<p && (pose===11 || teaching || !!conversation.value && o?.kind==='npc' && g.pos===p-1), speaking:speaker,
          wall, masked, candidate, bottle, water:t==='~', enemy:o && isEnemy(o), boss, target:focus.value===k && !!k,
          passed:o && g.flags[k] && ['lore','task'].includes(o.kind),
          trail:trail.value.includes(p), finish:trail.value.at(-1)===p,
          standing:g.pos===p,
        }],
      })
    }
  }
  return list
})
const info=computed(()=>{
  const o=hover.value
  if (o && o.scene===run.value.scene && siteHere(run.value,scene.value,o.pos)?.id===o.id && !hidden(run.value,o)) return o
  return selected.value ?? underfoot.value
})
const summary=computed(()=>{
  const o=info.value
  if (!o) return levelNotice.value ? toast.value.slice(levelNotice.value.length+1) : run.value.lastMessage
  if (isEnemy(o)) {
    const p=enemyStats(run.value,o)
    return '生命 '+p.max+'　攻 '+Math.floor(Math.max(p.atk,p.mag))+'　防 '+Math.floor(p.def)
  }
  return describe(o)
})
let holdTimer:number|undefined, marked=false, startX=0, startY=0, busy=false
function resize(){mobile.value=window.innerWidth<700}
function clearHold(){window.clearTimeout(holdTimer);pressed.value=false}
function hold(e:PointerEvent,pos:number){
  clearHold()
  pressed.value=true
  marked=false
  busy=walking.value
  // 在按下时取消旧指令，避免长按标记或慢速轻触期间先被带到上一目标。
  if (busy) clearMotion()
  if (e.pointerType==='mouse') return
  startX=e.clientX
  startY=e.clientY
  holdTimer=window.setTimeout(()=>{marked=true;mark(pos)},480)
}
function drag(e:PointerEvent){
  if (Math.hypot(e.clientX-startX,e.clientY-startY)>9) clearHold()
}
function tap(pos:number) {
  clearHold()
  if (marked) return
  hover.value=undefined
  select(pos,busy)
  busy=false
}
function flag(e:MouseEvent,pos:number) {
  if (marked || (e as PointerEvent).pointerType==='touch') return
  clearHold()
  marked=true
  mark(pos)
}
onMounted(()=>{
  window.addEventListener('resize',resize)
  window.addEventListener('pointerup',clearHold)
})
watch(scene,()=>{hover.value=undefined})
onBeforeUnmount(()=>{clearHold();window.removeEventListener('resize',resize);window.removeEventListener('pointerup',clearHold)})
</script>

<template>
<section class="mapFrame panel" :class="['scene-'+scene.key,{ peace:scene.floor===1, interior:scene.floor===1 && scene.key!=='f1' }]">
  <div class="mapTitle">
    <button class="levelButton" @click="open('fly')" aria-label="楼层与飞行">{{ scene.floor }}F</button>
    <h1>{{ scene.name }}</h1>
    <button v-if="hasEnemies" class="btn scoutBtn" :aria-pressed="scouting"
      :title="scouting?'结束探查':'原地查看怪物属性'" @pointerdown="clearMotion" @click="toggleScouting">
      <Art kind="lens"/>
      探查
    </button>
    <span v-if="bearing" class="direction">{{bearing}}</span>
    <button v-else-if="scene.threats.length" :aria-pressed="prefs.danger" class="dangerBtn" @click="prefs.danger=!prefs.danger">危险区</button>
    <button v-if="!bearing" class="labelsBtn" @click="mapLabels=!mapLabels" :aria-pressed="mapLabels">{{ scene.threats.length?'标注':mapLabels?'隐藏标注':'显示标注' }}</button>
  </div>
  <div class="viewport" :class="{scouting}" :style="{ '--side':camera.n }">
    <div class="tilemap" :key="scene.key" :style="mapStyle" :class="{labelled:mapLabels && !conversation,prologue}" role="group" :aria-label="scene.name" @pointerleave="hover=undefined">
      <button v-for="cell in cells" :key="cell.pos" class="cell" :class="cell.classes"
        :style="cell.style" tabindex="-1" :aria-label="cell.label"
        @pointerenter="e=>{if(e.pointerType==='mouse') hover=cell.door??cell.o}"
        @pointerdown="hold($event,cell.hit)" @pointermove="drag" @pointerup="clearHold" @pointercancel="clearHold"
        @contextmenu.prevent="flag($event,cell.hit)" @click="tap(cell.hit)">
        <span v-if="cell.hazard" class="dangerTile" :class="{ aura:cell.hazard.aura }">{{ cell.hazard.aura?'旗':cell.hazard.damage||'夹' }}</span>
        <MapObject v-if="cell.art" :run="run" :kind="cell.art" :frame="cell.frame" :chest="cell.chest"/>
        <span v-else-if="cell.kneeling" class="kneelingKing" aria-hidden="true"></span>
        <span v-if="cell.bubble" :class="['remark',bubblePosition(cell.pos)]" aria-hidden="true">{{cell.bubble}}</span>
        <span v-if="cell.lesson" class="lessonEffect" :style="demonstration"></span>
        <span v-if="cell.tag && (mapLabels || cell.o?.kind==='heal' || cell.o?.kind==='stairs' || cell.o?.kind==='building' || cell.objectiveHere && !cell.o?.role)" class="tileTag">{{ cell.tag }}</span>
        <span v-if="cell.o?.role" aria-hidden="true" :class="['rankMark',cell.o.role]"></span>
        <span v-else-if="cell.teaching" aria-hidden="true" class="call">!</span>
        <span v-else-if="cell.objectiveHere" aria-hidden="true" class="call">◆</span>
        <i v-if="cell.marked" class="marked"></i>
      </button>
      <div v-if="prologue" class="cell npc cameo" :class="{speaking:voice==='xiaoman'}">
        <MapObject :run="run" kind="xiaoman" :frame="voice==='xiaoman' && speaking?.expression===1?2:0"/>
        <span v-if="voice==='xiaoman'" class="remark">{{reaction}}</span>
      </div>
      <div class="walker" :class="{speaking:voice==='player'}" :style="playerStyle">
        <span v-if="voice==='player' && conversation" :class="['remark',bubblePosition(run.pos)]">{{reaction}}</span>
        <div class="walkerBody" :class="{running:walking}">
          <Art v-if="noviceStride" kind="novice" :frame="stepping?1:3" :style="{scale:facing===1?'-1 1':'1'}"/>
          <Art v-else :kind="jobIcon(run.job)" :frame="prologue?(voice==='clerk'||run.preference!==null?2:1):playerFrame"/>
        </div>
        <Art v-if="run.pet" class="familiar" :kind="run.pet==='stone'?'pet':'moth'"/>
        <Art v-if="underfoot" class="footBottle" kind="potion"/>
        <span v-if="first && !run.steps" class="youTag">你</span>
      </div>
    </div>
  </div>
  <div v-if="scouting" class="targetLine scoutHint" role="status">
    <strong>探查中</strong><span>点怪物看属性，点空地退出</span>
  </div>
  <div v-else class="targetLine">
    <div class="fieldCopy">
      <FieldSpeech v-if="roadside.length"/>
      <div v-if="info || !roadside.length || levelNotice" class="fieldInfo">
        <Art :kind="info?siteArt(run,info):'scroll'"/>
        <span>
          <strong v-if="info"><i v-if="info.role" aria-hidden="true" :class="['rankMark',info.role]"></i>{{ hidden(run,info)?'旧墙':mapTitle(run,info) }}</strong>
          {{ summary }}
        </span>
      </div>
    </div>
    <button v-if="underfoot && info?.id===underfoot.id" class="small primary" @click="act(underfoot)">喝血瓶</button>
    <button v-else-if="local && selected && selected.id===info?.id" class="small primary" @click="act(selected)">互动</button>
    <button v-else class="small btn" @click="open('chronicle')">剧情</button>
  </div>
</section>
</template>
