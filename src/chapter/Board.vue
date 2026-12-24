<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Art from './Art.vue'
import MapObject from './MapObject.vue'
import CaseDetails from './CaseDetails.vue'
import PaperBird from './PaperBird.vue'
import LanternMarket from './LanternMarket.vue'
import CityMap from './CityMap.vue'
import { cityFacade, districtName } from './content/city'
import StreetCrowd from './StreetCrowd.vue'
import { useResidentMotion } from './residentMotion'
import { useSession } from './session'
import { speakerArt } from './conversation'
import { siteKey, isEnemy, sites, type Site } from './content/tower'
import { mentorKeys } from './content/jobs'
import { residentSite, tour } from './content/outings'
import { training } from './quests'
import { availableCases, caseSteps, doorOf } from './content/cases'
import { adjacent, empty, hidden, isBottle, isResource, residentPosition, siteHere, threats } from './world'
import { mapTitle, shortName } from './residents'
import { enemyRank, fieldArt, painted, siteArt } from './visuals'
import { jobIcon } from './icons'

const {
  run,scene,walking,trail,focus,selected,local,objective,select,act,describe,mark,prefs,open,askSui,
  clearMotion,scouting,toggleScouting,scouted,mapLabels,toast,levelNotice,conversation,speaking,paperBird,receiveLetter,
}=useSession()
const voice=computed(()=>{
  const line=speaking.value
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
  if (above!==run.value.pos && above!==suiPos.value && !siteHere(run.value,s,above)) return ''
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
const previousStep=ref<number>()
function turn(delta:number) {
  facing.value=delta===-1?1:delta===1?2:delta<0?3:0
}
// 提交移动后按脚步转向，走近物件时在拾取或开战前朝向目标。
watch([scene,()=>run.value.pos],([s,to],[prev,from])=>{
  if (s!==prev || !adjacent(s,from,to)) { facing.value=0;previousStep.value=undefined;return }
  previousStep.value=from
  turn(to-from)
})
watch(local,near=>{
  if (near && selected.value && selected.value.pos!==run.value.pos) turn(selected.value.pos-run.value.pos)
},{flush:'sync'})
const stepping=computed(()=>walking.value && run.value.steps%2===1)
const playerFrame=computed(()=>facing.value+(stepping.value?4:0))
const hover=ref<Site>()
const pressed=ref(false)
const mobile=ref(typeof window!=='undefined' && window.innerWidth<700)
const city=computed(()=>scene.value.key==='f1')
const overview=ref<{x:number;y:number}>()
const zoom=ref(0)
const viewport=ref<HTMLElement>()
const background=computed(()=>'url('+terrain['./art/maps/'+scene.value.key+'.webp']+')')
watch([run,scene,()=>run.value.pos],()=>{ overview.value=undefined })
const camera=computed(()=>{
  const { width:w,height:h }=scene.value
  const n=city.value ? (mobile.value?19:23)+zoom.value*4 : Math.max(w,h)
  const x=Math.max(0,Math.min(w-n,overview.value?.x??run.value.pos%w-Math.floor(n/2)))
  const y=Math.max(0,Math.min(h-n,overview.value?.y??Math.floor(run.value.pos/w)-Math.floor(n/2)))
  return { n,x,y,w,h }
})
const {gesture,stride}=useResidentMotion(hover,pressed,p=>{
  const {x,y,n,w}=camera.value
  return p%w>=x && p%w<x+n && Math.floor(p/w)>=y && Math.floor(p/w)<y+n
})
const mapStyle=computed(()=>{
  const {n,w,h,x,y}=camera.value
  return {
    width:w/n*100+'%',height:h/n*100+'%',
    left:w<n?(n-w)*50/n+'%':'0',
    top:h<n?(n-h)*50/n+'%':'0',
    transform:'translate('+(-x/w*100)+'%,'+(-y/h*100)+'%)',
    '--cols':w,'--rows':h,
    backgroundImage:background.value,
  }
})
function cellPosition(p:number) {
  const w=scene.value.width
  return {transform:'translate('+(p%w*100)+'%,'+Math.floor(p/w)*100+'%)'}
}
// 小穗沿刚走过的脚印跟上。换层或狭道里宁可贴在身侧，也不遮住物件和箭道。
const suiPos=computed(()=>{
  const g=run.value,s=scene.value,p=g.pos
  const choices=[previousStep.value,p-1,p+1,p-s.width,p+s.width]
  return choices.find((n):n is number=>n!==undefined && adjacent(s,p,n) && empty(g,s,n) &&
    !siteHere(g,s,n) && !g.marks[s.key+':'+n] && !danger.value.some(d=>d.cells.includes(n)))
})
const suiFrame=computed(()=>{
  const p=suiPos.value
  if (p===undefined || !(walking.value || voice.value==='player')) return 0
  const diff=run.value.pos-p
  const direction=diff===1?2:diff===-1?1:diff<0?3:0
  return direction+(walking.value && !stepping.value?4:0)
})
// 纸鸟只跟随玩家，不占用地图格。优先停在身侧，避开人物、门和拾取物。
const perch=computed(()=>{
  const g=run.value,s=scene.value,x=g.pos%s.width,y=Math.floor(g.pos/s.width)
  const offsets=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]
  const [dx,dy]=offsets.find(([dx,dy])=>{
    const col=x+dx,row=y+dy
    if (col<0 || col>=s.width || row<0 || row>=s.height) return false
    const p=row*s.width+col
    return p!==suiPos.value && empty(g,s,p) && !siteHere(g,s,p)
  }) ?? [0,-1]
  return {left:dx*100+'%',top:dy*100+'%','--face':dx<0?-1:1}
})
const danger=computed(()=>threats(run.value,scene.value))
const underfoot=computed(()=>{
  const o=siteHere(run.value,scene.value,run.value.pos)
  return o && isBottle(o) && !walking.value ? o : undefined
})
const hasEnemies=computed(()=>scene.value.sites.some(o=>isEnemy(o) && !run.value.removed[o.id]))
const cityTarget=computed(()=>{
  if(!city.value)return
  const dest=residentSite(run.value,objective.value.targets[0])
  if(!dest)return
  const site=dest.scene==='f1'?dest:scene.value.sites.find(o=>o.target===dest.scene+'.X')
  if(site&&!hidden(run.value,site)&&!run.value.removed[site.id])return site
})
const bearing=computed(()=>{
  const o=cityTarget.value
  if(!o)return ''
  const pos=residentPosition(run.value,siteKey(o))
  const {w,x,y,n}=camera.value,col=pos%w,row=Math.floor(pos/w)
  const direction=(col<x?'西':col>=x+n?'东':'')+(row<y?'北':row>=y+n?'南':'')
  return direction?direction+' · '+(o.code==='U'?o.title:shortName(run.value,o)):''
})
const first=computed(()=>run.value.job===null)
/** 画在底图上的整座建筑和大型家具，点外缘也按原来的入口处理。 */
function facade(s:string,p:number) {
  if(s==='f1'){
    const code=cityFacade(p)
    if(code)return sites['f1.'+code]
  }
  if(s==='home'){
    if(p===48||p===50)return sites['home.T']
    if(p===12)return sites['home.M']
    if(p===14)return sites['home.H']
    if(p===34)return sites['home.C']
  }
  if(s==='hall' && p>=11 && p<=15)return sites['hall.L']
  if(s==='bake' && (p===1||p===7||p===9))return sites['bake.O']
  if(s==='inn' && (p===1||p===7))return sites['inn.D']
  if(s==='shop' && p===7)return sites['shop.S']
  if((s==='garden'||s==='stars'||s==='jewel')&&p>=2&&p<=4)return sites[s+'.T']
  if(s==='mill'&&(p===2||p===3||p===10))return sites['mill.T']
}
// 来客借用现有地点交谈，不占寻路格。多点取证时本人只在一处，其他地点只挂案签。
const caseMap=computed(()=>{
  const visits=new Map<string,string>()
  const people=new Map<string,string[]>()
  const g=run.value
  for (const c of availableCases(g)) {
    const steps=caseSteps(g,c)
    for (const t of steps) {
      if (t.part==='visit') continue
      const spot=sites[t.site]
      const target=spot.scene===g.scene?spot:g.scene==='f1'?doorOf(t.site):undefined
      if (target && !visits.has(siteKey(target))) visits.set(siteKey(target),c.icon)
    }
    const {part,site}=steps[0]
    if (c.id==='file1' && part!=='visit') continue
    if (sites[site].scene===g.scene)
      people.set(site,[...people.get(site)??[],c.id==='file1'?'catFamily':c.icon.replace('guest','visitor')])
  }
  return {visits,people}
})
const cells=computed(()=>{
  const g=run.value, s=scene.value, {n,w,h,x,y}=camera.value
  const teacher=s.floor===1 && g.job!==null && training(g).ready.length
    ? (s.key==='f1' && tour(g)[g.job].entrance) || mentorKeys[g.job] : null
  const list=[]
  const margin=1
  for (let r=Math.max(0,y-margin);r<Math.min(h,y+n+margin);r++) {
    for (let col=Math.max(0,x-margin);col<Math.min(w,x+n+margin);col++) {
      const p=r*w+col,t=s.tiles[p],wall=t==='#'
      const door=wall?facade(s.key,p):undefined
      if(city.value && wall && !door)continue
      const o=wall?undefined:siteHere(g,s,p)
      const k=o?siteKey(o):''
      const masked=o && hidden(g,o)
      const objectiveHere=!masked && !!o && objective.value.targets.includes(k) && (!mentorKeys.includes(k) || g.flags[k])
      const boss=o?.kind==='boss'||o?.kind==='elite'||o?.role==='chief'
      const source=s.at.get(p)
      const chest=source?.kind==='chest'?source:undefined
      const art=o?fieldArt(g,o):chest?'emptyChest':''
      const active=!!k && gesture.value===k
      const step=active?stride.value:0
      const mentorNear=mentorKeys.includes(k) && adjacent(s,g.pos,p)
      const demo=conversation.value?.demo
      const teaching=demo && art==='master'+demo.job
      const pose=teaching?3:mentorNear && g.pos===p-w?9:mentorNear && Math.abs(g.pos-p)===1?11:0
      const speaker=voice.value===art && !!o && (o.kind==='npc' || !!conversation.value && k===focus.value)
      const aside=active && !step && !conversation.value && !walking.value && !hover.value && !focus.value && adjacent(s,g.pos,p)
      const hazard=prefs.danger?danger.value.find(d=>d.cells.includes(p)):undefined
      const bottle=o && isBottle(o)
      const tag=o && !masked && !isResource(o) ? o.kind==='building'?o.title:shortName(g,o) : ''
      const focusPoint=selected.value
      const candidate=!!focusPoint && !o && empty(g,s,p) && adjacent(s,p,focusPoint.pos)
      const safeTitle=masked || (door && hidden(g,door))?'旧墙':(o?mapTitle(g,o):door?.title) ?? (wall?'墙':t==='~'?'水池':'空地')
      const title=g.pos===p?(bottle?'脚下血瓶':'你的位置'):safeTitle
      list.push({
        pos:p, o, art, tag, hazard, title, key:k, guest:caseMap.value.visits.get(k),visitors:caseMap.value.people.get(k),
        marked:g.marks[s.key+':'+p], objectiveHere, teaching:k===teacher,
        chest,door,hit:door?.pos??p,frame:active?(step?1:2):pose,style:{gridColumn:col+1,gridRow:r+1},
        bubble:speaker?reaction.value:aside?remarks[art]:undefined,lesson:teaching,
        label:title+'，第'+(col+1)+'列第'+(r+1)+'行'+(o?.role?'，'+enemyRank(o):''),
        classes:[o?.kind,o?.role, {
          toRight:step>0,toLeft:step<0,gesture:active && !step,facade:!!door,
          faceLeft:!active && g.pos<p && (pose===11 || teaching || !!conversation.value && o?.kind==='npc' && g.pos===p-1), speaking:speaker,
          wall, masked, candidate, bottle, painted:o&&painted(o),water:t==='~', enemy:o && isEnemy(o), boss, target:focus.value===k && !!k,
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
  return describe(o)
})
let holdTimer:number|undefined, marked=false, startX=0, startY=0, busy=false
function resize(){mobile.value=window.innerWidth<700}
let panStart:{x:number;y:number;id:number}|undefined
function clearHold(){window.clearTimeout(holdTimer);pressed.value=false;panStart=undefined}
function hold(e:PointerEvent,pos:number){
  clearHold()
  pressed.value=true
  marked=false
  busy=walking.value
  // 在按下时取消旧指令，避免长按标记或慢速轻触期间先被带到上一目标。
  if (busy) clearMotion()
  startX=e.clientX
  startY=e.clientY
  if(city.value&&e.isPrimary&&e.button===0)panStart={x:camera.value.x,y:camera.value.y,id:e.pointerId}
  if (e.pointerType==='mouse'||pos<0) return
  holdTimer=window.setTimeout(()=>{marked=true;mark(pos)},480)
}
function drag(e:PointerEvent){
  const dx=e.clientX-startX,dy=e.clientY-startY
  if(!pressed.value||(!marked&&Math.hypot(dx,dy)<=8))return
  window.clearTimeout(holdTimer)
  if(!panStart||panStart.id!==e.pointerId||!viewport.value)return
  viewport.value.setPointerCapture(e.pointerId)
  const unit=viewport.value.clientWidth/camera.value.n
  marked=true
  hover.value=undefined
  overview.value={x:panStart.x-Math.round(dx/unit),y:panStart.y-Math.round(dy/unit)}
}
function magnify(delta:number) {
  const next=Math.max(-1,Math.min(2,zoom.value+delta))
  if(overview.value){
    const shift=(zoom.value-next)*2
    overview.value={x:camera.value.x+shift,y:camera.value.y+shift}
  }
  zoom.value=next
}
function scroll(e:WheelEvent) {
  if(!city.value||!e.deltaY)return
  e.preventDefault()
  magnify(Math.sign(e.deltaY))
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
    <h1>{{ city ? districtName(run.pos) : scene.name }}</h1>
    <button v-if="hasEnemies" class="btn scoutBtn" :aria-pressed="scouting"
      :title="scouting?'结束探查':'原地查看怪物属性'" @pointerdown="clearMotion" @click="toggleScouting">
      <Art kind="lens"/>
      探查
    </button>
    <button v-if="bearing && cityTarget" class="btn direction" @click="select(residentPosition(run,siteKey(cityTarget)))">{{bearing}} ›</button>
    <button v-else-if="scene.threats.length" :aria-pressed="prefs.danger" class="dangerBtn" @click="prefs.danger=!prefs.danger">危险区</button>
    <button v-if="!bearing" class="labelsBtn" @click="mapLabels=!mapLabels" :aria-pressed="mapLabels">{{ scene.threats.length?'标注':mapLabels?'隐藏标注':'显示标注' }}</button>
  </div>
  <div ref="viewport" class="viewport" :class="{scouting}" :style="{ '--side':camera.n }"
    @pointermove="drag" @pointercancel="clearHold" @wheel="scroll">
    <template v-if="city">
      <CityMap :camera="camera" :objective="cityTarget"/>
      <div class="cityZoom">
        <button v-if="overview" @click="overview=undefined" aria-label="回到角色">◎</button>
        <button :disabled="zoom===-1" aria-label="放大" @click="magnify(-1)">+</button>
        <button :disabled="zoom===2" aria-label="缩小" @click="magnify(1)">−</button>
      </div>
    </template>
    <div class="tilemap" :key="scene.key" :style="mapStyle" :class="{labelled:mapLabels,detached:overview}" role="group" :aria-label="scene.name" @pointerleave="hover=undefined" @pointerdown.self="hold($event,-1)">
      <CaseDetails :scene="scene.key" :run="run" :speaker="voice"/>
      <template v-if="scene.key==='f1'">
        <LanternMarket :released="run.flags['f1.e']" :tied="run.storyLog.includes('knot.loop')"/>
        <StreetCrowd :camera="camera" :pressed="pressed" :sui="suiPos"/>
      </template>
      <button v-for="cell in cells" :key="cell.pos" class="cell" :class="cell.classes"
        :style="cell.style" tabindex="-1" :aria-label="cell.label" :data-point="cell.key"
        @pointerenter="e=>{if(e.pointerType==='mouse') hover=cell.door??cell.o}"
        @pointerdown="hold($event,cell.hit)" @pointerup="clearHold" @pointercancel="clearHold"
        @contextmenu.prevent="flag($event,cell.hit)" @click="tap(cell.hit)">
        <span v-if="cell.hazard" class="dangerTile" :class="{ aura:cell.hazard.aura }">{{ cell.hazard.sources.some(scouted)?(cell.hazard.aura?'旗':cell.hazard.damage||'夹'):'!' }}</span>
        <MapObject v-if="cell.art" :run="run" :kind="cell.art" :frame="cell.frame" :chest="cell.chest"/>
        <Art v-for="person in cell.visitors" :key="person" class="visitor" :kind="person"/>
        <Art v-if="cell.guest" class="caseMarker" :kind="cell.guest"/>
        <span v-if="cell.key==='f1.w' && run.storyLog.includes('knot.well')" class="wellKnot" aria-hidden="true"></span>
        <span v-if="cell.bubble" :class="['remark',bubblePosition(cell.pos)]" aria-hidden="true">{{cell.bubble}}</span>
        <span v-if="cell.lesson" class="lessonEffect" :style="demonstration"></span>
        <span v-if="cell.tag && (mapLabels || cell.o?.kind==='stairs' || cell.objectiveHere && !cell.o?.role)" class="tileTag">{{ cell.tag }}</span>
        <span v-if="cell.o?.role" aria-hidden="true" :class="['rankMark',cell.o.role]"></span>
        <span v-else-if="cell.teaching" aria-hidden="true" class="call">!</span>
        <span v-else-if="cell.objectiveHere" aria-hidden="true" class="call">◆</span>
        <i v-if="cell.marked" class="marked"></i>
      </button>
      <div class="walker littleScout" aria-hidden="true" :class="{speaking:voice==='sui',beside:suiPos===undefined}" :style="cellPosition(suiPos??run.pos)">
        <span v-if="voice==='sui'" :class="['remark',bubblePosition(suiPos??run.pos)]">{{reaction}}</span>
        <div class="walkerBody" :class="{running:walking}"><Art kind="sui" :frame="suiFrame"/></div>
      </div>
      <div class="walker" :class="{speaking:voice==='player'}" :style="cellPosition(run.pos)">
        <span v-if="voice==='player' && conversation" :class="['remark',bubblePosition(run.pos)]">{{reaction}}</span>
        <div class="walkerBody" :class="{running:walking}">
          <Art :kind="jobIcon(run.job)" :frame="playerFrame"/>
        </div>
        <Art v-if="underfoot" class="footBottle" kind="potion"/>
        <span v-if="first && !run.steps" class="youTag">你</span>
        <Transition name="delivery">
          <PaperBird v-if="paperBird" :style="perch" :class="{quiet:conversation}"
            @pointerenter="hover=undefined" @click.stop="receiveLetter"/>
        </Transition>
      </div>
    </div>
  </div>
  <div v-if="scouting" class="targetLine scoutHint" role="status">
    <strong>探查中</strong><span>点怪物查看属性和技能，点空地退出</span>
  </div>
  <div v-else class="targetLine">
    <div class="fieldCopy">
      <div class="fieldInfo">
        <Art :kind="info?siteArt(run,info):'scroll'"/>
        <span>
          <strong v-if="info"><i v-if="info.role" aria-hidden="true" :class="['rankMark',info.role]"></i>{{ hidden(run,info)?'旧墙':mapTitle(run,info) }}</strong>
          {{ summary }}
        </span>
      </div>
    </div>
    <button class="suiTalk" aria-label="问问小穗" @click="askSui"><Art kind="sui"/>小穗</button>
    <button v-if="underfoot && info?.id===underfoot.id" class="small primary" @click="act(underfoot)">喝血瓶</button>
    <button v-else-if="local && selected && selected.id===info?.id" class="small primary" @click="act(selected)">互动</button>
    <button v-else class="small btn" @click="open('chronicle')">剧情</button>
  </div>
</section>
</template>
