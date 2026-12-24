<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { advanceBattle, beginBattle } from '../chapter/combat'
import { isActive, jobs, maxPassive, passiveText, pathLabels, skills, skillKeys, spellPaths } from '../chapter/content/jobs'
import { foeOf } from '../chapter/content/enemies'
import { sites } from '../chapter/content/tower'
import { enemyArt } from '../chapter/visuals'
import { apprentice, attributes, learn } from '../chapter/inventory'
import { freshRun, heroineName, type Job, type Skill, type SpellPath } from '../chapter/model'
import { audible, unlockBattleAudio, volume } from './audio'
import { createVoice } from '../chapter/voice'
import BattleStage from './BattleStage.vue'
import DuelMeters from './DuelMeters.vue'
import FoeSprite from './FoeSprite.vue'
import Art from '../chapter/Art.vue'
import { jobIcon, skillIcon, heroResource } from '../chapter/icons'
import { scenery } from '../chapter/places'
import Artbook from './Artbook.vue'
import RoyalScene from './RoyalScene.vue'
import { target, type Beat } from './motion'

const gallery=ref(false),paused=ref(false)
const voice=createVoice({get voice(){return audible.value},get voiceVolume(){return volume.value}})
const throne=ref(location.hash==='#throne'||import.meta.env.MODE==='casefilm')
const roster:Job[]=[0,1,2,3]
const job=ref<Job>(1), speed=ref(2)
const path=ref<SpellPath>('meteor')
const stage=ref<InstanceType<typeof BattleStage>>()
const theater=ref<HTMLElement>()
const picks=computed(()=>[null,...skillKeys.filter(k=>skills[job.value][k]),'special'] as const)
type Pick=(typeof picks.value)[number] | 'auto'
const selected=ref<Pick>('special')
const playing=ref(false)
const special=computed(()=>['双刀终结',path.value==='meteor'?'双重陨石':'飞弹连发','虚弱回春','格挡反击'])
const enemy=computed(()=>sites[job.value===0?'f8.W':'f4.z'])
const foeId=computed(()=>enemyArt(enemy.value))
const names=computed(()=>[jobs[job.value].title,enemy.value.title])
const level=ref(maxPassive)
const hp=ref([attributes({ ...freshRun(),job:job.value,passiveLevel:level.value }).max,foeOf(enemy.value).stats.max])
const max=ref([...hp.value])
const charge=ref(0), shield=ref(0), armor=ref(0)
const result=ref('')

/** 演示与首章共用结算。单招预置触发条件，职业连招从零资源起步。 */
function performanceFor(pick:Pick) {
  const g=freshRun(), j=job.value
  apprentice(g,j,jobs[j].title)
  g.scene=enemy.value.scene
  g.seed=72
  g.passiveLevel=level.value
  for (const key of skillKeys) learn(g,key)
  g.hp=attributes(g).max
  if (g.spellPaths) {
    g.preset=path.value==='meteor'?2:1
    g.spellPaths[g.preset]=path.value
  }
  if (pick==='special') {
    if (j===1) g.presets[g.preset]=['E','C',path.value==='meteor'?'B':'A',null,'X',null]
    if (j===2) g.presets[0]=['A','B','D','C',null,null]
  } else if (pick!=='auto') {
    const row=g.presets[g.preset]
    row.fill(null)
    if (pick) row[isActive(pick)?0:4]=pick
  }
  beginBattle(g,enemy.value)
  const b=g.battle!
  const beats:Beat[]=[]
  max.value=[g.hp,b.hp]
  shield.value=0
  armor.value=b.armor
  if (pick==='special') {
    if (j===3) {
      b.enemyCast='G'
      b.playerTime=0
    }
    if (j!==1) g.hp-=j===2?350:j===0?85:130
  } else if (pick!=='auto') {
    // 单招演示先给玩家出手机会，反制要在敌人消耗预置蓄力前出手。
    b.playerTime=0
    if (pick==='X'||j===2 && pick==='C') b.charge=jobs[j].cap
    if (pick==='X' && j===1) b.lastSpell=path.value==='meteor'?'B':'A'
    if (pick==='Y') b.enemyCast=j===1?'L':'G'
    if (pick==='U'||pick==='V') {
      b.charge=jobs[j].cap
      if (j===0) b.used.evaded=1
      if (j===2) { b.weaken=3;b.used.penance=4 }
      if (j===3) b.used.blocked=1
      g.hp=Math.floor(g.hp*.3)
    }
    if (j===1 && pick==='H') { b.shields.push({amount:120});shield.value=120 }
    if (j===2 && (pick==='B'||pick==='C')) g.hp-=420
  }
  hp.value=[g.hp,b.hp]
  charge.value=b.charge
  do {
    advanceBattle(g,beats)
    if (pick==='special') {
      const finish=j===2?'神恩祷言':skills[j].X.name
      if (b.side==='hero' && b.last.startsWith(finish) && b.casting===null) break
    } else if (pick!=='auto' && b.playerRound && b.casting===null && !(j===3 && pick==='Y' && b.guard)) break
  } while (g.battle)
  let end=''
  if (pick==='auto') end=g.records[0].outcome+' · 受伤 '+b.report.received+' · 恢复 '+b.report.healed
  else if (pick==='special') {
    const segments=beats.filter(v=>v.side==='hero' && v.skill===(j===2?'C':'X') && v.cue!=='charge')
    const final=segments[0]
    if (final) end=final.label+(segments.length>1?' ×'+segments.length:'')
  }
  return {beats,end}
}
function impact(beat:Beat) {
  const i=target(beat)==='hero'?0:1
  hp.value[i]+=(beat.healed??0)-(beat.damage??0)
  if (beat.recovered) hp.value[0]+=beat.recovered
  const barrier=i===0?shield:armor
  barrier.value+=(beat.shield??0)-(beat.absorbed??0)
  if (beat.charge!==undefined) charge.value=beat.charge
  result.value=beat.label + (beat.guarded?' · 格挡':beat.missed?' · 闪避':beat.critical?' · 暴击':'')
}
function label(pick:Pick) {
  if (pick==='special') return special.value[job.value]
  if (pick==='auto') return '自动战斗'
  return pick ? skills[job.value][pick].name : job.value===0?'双刀普攻':'普通攻击'
}
async function replay(pick:Pick,j=job.value) {
  unlockBattleAudio()
  stage.value!.stop()
  paused.value=false
  job.value=j
  selected.value=pick
  result.value=label(pick)
  const {beats,end}=performanceFor(pick)
  playing.value=true
  await nextTick()
  theater.value?.scrollIntoView({block:'nearest'})
  if (await stage.value!.play(beats)) {
    playing.value=false
    if (end) result.value=end
  }
}
function leaveTheater(royal=false) {
  stage.value?.stop()
  playing.value=false
  paused.value=false
  throne.value=royal
  gallery.value=!royal
}
function backFromThrone() {
  throne.value=false
  if (location.hash==='#throne') history.replaceState(null,'',location.href.split('#')[0])
}
async function perform(j:Job,key?:Skill) {
  gallery.value=false
  await nextTick()
  replay(key??'special',j)
}
function pickIcon(key:Pick) {
  if(key==='special') return heroResource[job.value]
  if(key==='auto' || key===null) return job.value===1||job.value===2?'staff':'sword'
  return skillIcon(job.value,key)
}
</script>

<template>
  <RoyalScene v-if="throne" cut="entrance" preview :job="job" :player="heroineName" :voice="voice" @back="backFromThrone"/>
  <Artbook v-else-if="gallery" @back="gallery=false" @perform="perform"/>
  <main v-else class="showcase kingdom" :style="scenery(enemy.scene)">
    <div class="worldBackdrop" aria-hidden="true"></div>
    <section class="showBoard">
      <header class="demoHead">
        <h1><Art kind="blades"/> 战斗演示</h1>
        <button class="btn" @click="leaveTheater(true)"><Art kind="crown"/>王座演出</button>
        <button class="btn" @click="leaveTheater()"><Art kind="book"/>美术图鉴</button>
      </header>
      <div class="jobs">
        <button v-for="j in roster" :key="j" class="btn" :aria-pressed="j===job" @click="replay('special',j)">
          <Art :kind="jobIcon(j)"/><span>{{ jobs[j].title }}</span>
        </button>
      </div>
      <div class="showGrid">
        <div class="panel theater" ref="theater">
          <DuelMeters :job="job" :hero="names[0]" :foe="names[1]" :enemy="foeId"
            :hp="hp[0]" :max="max[0]" :opponent="hp[1]" :foe-max="max[1]" :shield="shield" :armor="armor"/>
          <BattleStage ref="stage" :job="job" :speed="speed" :paused="paused" :defeated="!hp[0]" @impact="impact">
            <template #hero><Art :kind="'combat'+job"/></template>
            <template #foe="{frame}"><FoeSprite :kind="foeId" :frame="frame" :defeated="!hp[1]"/></template>
          </BattleStage>
          <div class="readout between">
            <b aria-live="polite">{{paused?'暂停中':result||jobs[job].style}}</b>
            <span>{{ jobs[job].resource }} {{charge}} / {{jobs[job].cap}}</span>
          </div>
          <footer>
            <div class="pills" role="group" aria-label="播放速度">
              <button v-for="s in [1,2,4]" :key="s" :aria-pressed="s===speed" @click="speed=s">{{s}}×</button>
            </div>
            <button v-if="playing" class="btn small" @click="paused=!paused">{{paused?'继续':'暂停'}}</button>
            <button class="btn small" @click="replay('auto')">自动战斗</button>
            <button class="primary" @click="replay(selected)">{{playing || result?'重播':'播放连招'}}</button>
          </footer>
        </div>
        <aside class="panel controls">
          <h2 class="withIcon"><Art :kind="heroResource[job]"/>{{ jobs[job].passive }}</h2>
          <div class="pills" role="group" aria-label="核心被动等级">
            <button v-for="lv in maxPassive" :key="lv" :aria-pressed="level===lv" @click="level=lv;replay(selected)">{{lv}} 级</button>
          </div>
          <div v-if="job===1" class="pills" role="group" aria-label="法术专精">
            <button v-for="p in spellPaths" :key="p" :aria-pressed="path===p" @click="path=p;replay('special')">{{ pathLabels[p] }}</button>
          </div>
          <p class="subtle">{{ passiveText(job,level,path) }}</p>
          <div class="choices">
            <button v-for="pick in picks" :key="pick??'normal'" class="btn" :aria-pressed="pick===selected" @click="replay(pick)">
              <Art :kind="pickIcon(pick)"/>{{ label(pick) }}
            </button>
          </div>
        </aside>
      </div>
    </section>
  </main>
</template>

<style scoped>
.showcase { display:grid;place-items:center;padding:20px }
.showBoard { width:min(100%,1140px);min-width:0 }
.demoHead,h1,footer { display:flex;align-items:center;gap:10px }
.demoHead { margin-bottom:14px }
.demoHead h1 { margin-right:auto }
h1 { font-size:clamp(20px,2.3vw,32px);color:var(--gold);text-shadow:0 2px 2px #120c21 }
h1 .art { width:44px }
.jobs,.choices,.showGrid { display:grid;gap:10px }
.jobs { grid-template-columns:repeat(4,1fr);margin:0 0 16px }
.jobs button { border-color:#ac8855;gap:12px;font-size:16px;padding:3px }
.jobs .art { width:45px }
.jobs button[aria-pressed=true],.choices button[aria-pressed=true] { border-color:#ffe793;box-shadow:inset 0 0 0 2px #88613c,0 0 0 1px #15142a;background:linear-gradient(#335665,#1a434c);color:#ffdf8d }
.showGrid { grid-template-columns:minmax(0,1fr) minmax(304px,31%);gap:18px;align-items:start }
.theater,.controls { padding:18px;min-width:0 }
.readout { margin:15px 0 8px;line-height:1.4 }
.readout b { color:var(--deep) }
.readout span { color:var(--jade);font-size:14px;white-space:nowrap }
footer { border-top:1px solid var(--line);padding-top:10px;flex-wrap:wrap }
footer .pills { margin:0 auto 0 0 }
footer .primary { min-width:92px }
.controls h2 { display:flex;gap:8px;font-size:18px;color:var(--deep) }
.controls h2 .art { width:36px }
.controls .pills button { flex:1;padding-inline:5px }
.controls p { min-height:4.8em }
.choices { grid-template-columns:repeat(2,1fr);gap:8px }
.choices button { padding:6px 4px;gap:6px;min-height:46px }
.choices .art { width:30px }
.choices button:last-child:nth-child(odd) { grid-column:1/-1 }
@media(max-width:910px){
  .showcase { padding:14px 10px;align-items:start }
  .showBoard { width:min(100%,696px) }
  .showGrid { grid-template-columns:100%;gap:10px }
  .theater,.controls { padding:12px }
  .choices { grid-template-columns:repeat(3,1fr);gap:7px }
  .choices button:last-child:nth-child(odd) { grid-column:auto }
  .controls p { min-height:0 }
  .choices button { font-size:13px }
  .controls .pills { margin:6px 0 }
}
@media(max-width:580px){
  .jobs { gap:5px;margin-bottom:10px }.jobs .art { width:29px }
  .jobs button { font-size:13px;gap:2px }
  .demoHead { margin-bottom:9px;gap:5px }.demoHead .btn { font-size:13px;min-height:36px;padding:4px 7px }
  h1 .art { width:30px }
  footer { gap:5px;justify-content:end }
  footer .pills { flex-wrap:nowrap;gap:3px }
  footer :is(.btn,.primary,.pills button) { padding:4px 7px;font-size:12px;min-height:34px;min-width:29px }
  .choices button { flex-direction:column;gap:2px;font-size:12px }
  .readout b,.readout span { font-size:12px }
}
@media(max-width:395px) {
  .demoHead .btn .art { display:none }
  .demoHead h1 { font-size:17px;gap:5px }
}
</style>
