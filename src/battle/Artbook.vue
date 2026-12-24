<script setup lang="ts">
import { computed, ref } from 'vue'
import Art from '../chapter/Art.vue'
import Portrait from '../chapter/Portrait.vue'
import CaseDetails from '../chapter/CaseDetails.vue'
import { evidence, stills } from '../chapter/caseArt'
import StoryPicture from '../chapter/StoryPicture.vue'
import MapObject from '../chapter/MapObject.vue'
import LanternMarket from '../chapter/LanternMarket.vue'
import { enemyArt, fieldArt } from '../chapter/visuals'
import { jobIcon, skillIcon } from '../chapter/icons'
import { cases } from '../chapter/content/cases'
import { gear, grades, items, statText } from '../chapter/content/items'
import { jobs, mentorKeys, skills, skillKeys } from '../chapter/content/jobs'
import { courses } from '../chapter/content/lessons'
import { chiefs, isEnemy, scenes, sites, siteKey } from '../chapter/content/tower'
import { foeOf, foes, phases } from '../chapter/content/enemies'
import { siteHere, isBottle } from '../chapter/world'
import { chats } from '../chapter/content/dialogue'
import { relics } from '../chapter/relics'
import { affixes } from '../chapter/affixes'
import { freshRun, type Job, type Skill } from '../chapter/model'
import { scenery } from '../chapter/places'
import '../chapter/camp.css'

defineEmits<{back:[];perform:[job:Job,key?:Skill]}>()
const pages=['场景','角色','居民','头像','守将','怪物','物证','陈设','插画','技能','遗物','词条','装备','物品','教材'] as const
type Page=typeof pages[number]
const page=ref<Page>('场景')
const index=ref(0)
const sceneKey=ref('f2')
const scene=computed(()=>scenes[sceneKey.value])
const terrain=import.meta.glob<string>('../chapter/art/maps/*.webp',{eager:true,import:'default'})
const showPieces=ref(true)
const frame=ref(0)
const g=freshRun()
// 塔内教材按剑客展示，主城与公会保留拜师前的布置。
const mapRun=computed(()=>scene.value.floor===1?g:{...g,job:0 as Job})
const mapPieces=computed(()=>{
  const s=scene.value
  return [...s.tiles].flatMap((_,p)=>{
    const o=siteHere(mapRun.value,s,p)
    return o?[{o,kind:fieldArt(mapRun.value,o),x:p%s.width,y:Math.floor(p/s.width)}]:[]
  })
})
interface Entry { name:string;icon:string;note:string;poses?:string[];role?:Job;skill?:Skill }
const directions=['正面','向左','向右','背面','前行','左行','右行','上行']
const cast:Record<string,string>={
  sage:'陆长生',inspector:'沈鸢',pupil:'宁宁',instructor:'莱因哈特',
  postman:'老葛',porter:'骨头七号',watchman:'老白',curator:'馆长先生',
  stranger:'无名的冒险者',baker:'阿禾',jarl:'加尔',grill:'奥古斯',
  child:'小时候的'+g.name,medic:'救护兵',youngSage:'年轻的陆长生',oldKing:'先王',
}
const decor:Record<string,string>={
  sweets:'蓝伞糖摊',cordon:'警备局封条',prints:'脚印',brokenStatue:'勇者像',flowerStatue:'献花后的勇者像',bulletin:'结案公报',
  press:'印刷机',beacons:'双灯',pipe:'传声管',linen:'带箭孔的白布',dummy:'木头人',books:'教材箱',
  breakers:'分离机',mirror:'缺角的镜子',names:'刻名的门',remains:'王铠残片',
}
const lists:Record<Exclude<Page,'场景'|'插画'>,Entry[]>={
  头像:[...Object.entries(cast),...cases.map((c,i)=>[c.icon,i===0?'乌梅':i===4?'韩立':c.guest])].map(([icon,name],i)=>({
    icon,name,note:'',poses:['平常','笑','惊讶','严肃','生气','害羞','窘迫','悲伤'].slice(0,i<4?8:4),
  })),
  物证:evidence.map(e=>({...e,note:'案卷 · '+e.cue})),
  陈设:Object.entries(decor).map(([icon,name])=>({icon,name,note:''})),
  守将:Object.values(chiefs).map(o=>({
    name:o.title,icon:enemyArt(o),note:scenes[o.scene].floor+'F · '+foeOf(o).traits,poses:['站立','出招'],
  })),
  角色:[
    {name:g.name,icon:jobIcon(null),note:'麦灯巷的女冒险者',poses:directions},
    ...cases.map((c,i)=>({name:i===0?'乌梅':i===4?'韩立 · 厉先生':c.guest,icon:c.icon,note:c.world+' · '+c.title})),
    {name:'小穗',icon:'sui',note:'外号「红线」。从小跟着老大跑遍了魔王城。',poses:directions},
    ...jobs.map((j,i)=>({name:j.title,icon:jobIcon(i),note:j.style+' · '+j.passive,role:i as Job,poses:directions})),
    {name:'小石甲',icon:'pet',note:'咕叽在岗哨照顾的小家伙，喜欢扫地。'},
    {name:'豆灯',icon:'moth',note:'老葛的灯蛾，闻一闻信封就知道该送去哪家。'},
    ...['sage','inspector','pupil','pupilFree','youngSage','instructor','apparition'].map(icon=>({
      name:icon==='pupilFree'?'宁宁 · 结案后':icon==='apparition'?'教习残影':cast[icon],
      icon,note:'',poses:['站立','迈步','招手','收脚'],
    })),
  ],
  遗物:Object.values(relics).map(r=>({name:r.name,icon:r.icon,note:[r.grade,r.job===undefined?'通用':jobs[r.job].title,r.effect].join(' · ')})),
  词条:Object.values(affixes).map(a=>({name:a.name,icon:a.icon,note:a.effect})),
  技能:jobs.flatMap((j,i)=>skillKeys.filter(key=>skills[i][key]).map(key=>({
    name:skills[i][key].name,icon:skillIcon(i,key),note:j.title+' · '+skills[i][key].info,role:i as Job,skill:key,
  }))),
  装备:Object.values(gear).map(v=>({name:v.name,icon:v.icon,note:[grades[v.grade],v.slot,statText(v.stats),v.effect].filter(Boolean).join(' · ')})),
  物品:Object.values(items),
  教材:courses.flat(),
  居民:Object.keys(chats).map(k=>({
    name:chats[k].title,icon:fieldArt(g,sites[k]),note:chats[k].paragraphs[0].replaceAll('{姓名}',g.name),
    poses:mentorKeys.includes(k)?['站立','迈步','待机']:['站立','迈步','待机','收脚'],
  })).concat(cases.map((c,i)=>({name:i===0?'乌梅':c.guest,icon:'visitor'+i,note:c.title,poses:['站立']}))),
  怪物:Object.entries(foes).flatMap(([id,o])=>{
    const site=Object.values(sites).find(site=>isEnemy(site) && enemyArt(site)==='foe.'+id)
    if (!site && id!=='shattered' && id!=='last') return []
    const poses=['throne','shattered','last'].includes(id)?['站立','攻击','施法','受击']:['站立','出招']
    return {name:site?.title??(id==='shattered'?phases[1]:phases[2]),icon:'foe.'+id,note:o.species+' · '+o.traits,poses}
  }),
}
const entries=computed(()=>page.value==='场景'||page.value==='插画'?[]:lists[page.value])
const current=computed(()=>entries.value[index.value])
function choose(tab:Page) {
  page.value=tab
  index.value=0
  frame.value=0
}
</script>

<template>
  <main class="kingdom gallery" :style="scenery(sceneKey)">
    <div class="worldBackdrop"></div>
    <div class="bookWrap">
      <div class="between topBar">
        <h1 class="withIcon"><Art kind="book"/>美术图鉴</h1>
        <button class="btn" @click="$emit('back')">返回战斗演示</button>
      </div>
      <div class="pills">
        <button v-for="tab in pages" :key="tab" :aria-pressed="tab===page" @click="choose(tab)">{{tab}}</button>
      </div>
      <div v-if="page==='场景'" class="mapBook">
        <div class="panel maps">
          <h2>{{scene.name}}</h2>
          <label class="setting">显示人物与物件<input type="checkbox" v-model="showPieces"/></label>
          <select v-model="sceneKey" aria-label="切换场景">
            <option v-for="s in scenes" :key="s.key" :value="s.key">{{s.floor}}F · {{s.name}}</option>
          </select>
          <div class="locations">
            <button v-for="s in scenes" :key="s.key" :aria-pressed="s.key===sceneKey" @click="sceneKey=s.key">
              <b>{{s.floor}}F</b>{{s.name}}
            </button>
          </div>
        </div>
        <div class="panel panorama" :class="'scene-'+scene.key">
          <div class="viewport" :style="{'--side':scene.width,aspectRatio:scene.width+'/'+scene.height}">
            <div class="tilemap" :style="{'--cols':scene.width,'--rows':scene.height,backgroundImage:'url('+terrain['../chapter/art/maps/'+scene.key+'.webp']+')'}">
              <LanternMarket v-if="scene.key==='f1'"/>
              <template v-if="showPieces">
                <CaseDetails :scene="scene.key" :run="mapRun"/>
                <div v-for="{o,kind,x,y} in mapPieces" :key="siteKey(o)" class="cell" :data-point="siteKey(o)" :class="[o.kind,{bottle:isBottle(o),enemy:isEnemy(o),boss:o.role==='chief'||o.kind==='boss'||o.kind==='elite'}]"
                  :title="o.title" :style="{gridColumn:x+1,gridRow:y+1}">
                  <MapObject v-if="kind" :kind="kind" :frame="0" :run="mapRun"/>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
      <div v-else-if="page==='插画'" class="illustrations panel">
        <StoryPicture :picture="stills[index]"/>
        <div class="locations">
          <button v-for="(pic,i) in stills" :key="pic.cue+'-'+pic.start" :aria-pressed="i===index" @click="index=i">
            <b>{{pic.cue.startsWith('file')?'奇案 '+pic.cue[4]:pic.cue}}</b>{{pic.name}}
          </button>
        </div>
      </div>
      <div v-else class="catalog panel">
        <div class="focusArt">
          <Portrait v-if="page==='头像'" :kind="current.icon" :expression="frame" class="art"/>
          <Art v-else :kind="current.icon" :frame="frame"/>
          <div>
            <small>{{page}}　{{index+1}} / {{entries.length}}</small>
            <h2>{{current.name}}</h2>
            <p>{{current.note}}</p>
            <div v-if="current.poses" class="pills">
              <button v-for="(v,i) in current.poses" :key="v" :aria-pressed="frame===i" @click="frame=i">{{v}}</button>
            </div>
            <button v-if="current.role!==undefined" class="primary small perform" @click="$emit('perform',current.role,current.skill)">
              {{current.skill?'演示这招':'演示连招'}}
            </button>
          </div>
        </div>
        <div class="showItems">
          <button v-for="(v,i) in entries" :key="v.icon" :aria-pressed="i===index" @click="index=i;frame=0">
            <Portrait v-if="page==='头像'" :kind="v.icon" :expression="0" class="art"/>
            <Art v-else :kind="v.icon"/>
            <span>{{v.name}}</span>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.bookWrap { margin:auto;width:min(1090px,96vw);padding:12px 0 25px }
.topBar { margin:0 }
h1 { display:flex;align-items:center;color:var(--gold);font-size:24px;text-shadow:1px 2px 3px #1c1426 }
h1 .art { width:40px }
h2 { font-size:18px;color:var(--deep) }
.pills { gap:6px }
.bookWrap>.pills { padding:0 0 6px }
.bookWrap>.pills button { border:1px solid #ad865b;min-width:65px }
.mapBook { display:grid;grid-template-columns:280px minmax(0,1fr);align-items:start;gap:16px }
.illustrations { display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:12px;padding:12px;align-items:center }
.illustrations .storyStill { width:100%;max-height:max(240px,100svh - 208px);object-fit:contain;border-radius:4px }
.illustrations svg.storyStill { width:auto;max-width:100%;justify-self:center;height:auto }
.illustrations .locations { display:grid;max-height:max(200px,100svh - 208px) }
.illustrations .locations b { min-width:3.2em }
.maps,.catalog { padding:20px }
.maps select { display:none }
.locations { display:grid;gap:4px;max-height:calc(100svh - 263px);overflow:auto }
.locations button { text-align:left;font-size:14px;padding:6px;display:flex;gap:10px }
.locations b { color:var(--gold);min-width:2em }
.panorama { padding:12px;max-width:min(100%,max(540px,100svh - 151px));justify-self:center;width:100% }
.tilemap { inset:0 }
.cell { cursor:inherit }
.catalog { display:grid;grid-template-columns:215px 1fr;gap:20px }
.focusArt { align-self:start;position:sticky;top:15px;display:grid;gap:10px;text-align:center }
.focusArt>.art { width:80%;margin:0 auto;filter:drop-shadow(0 5px 10px #0c112b) }
.focusArt p { font-size:14px;line-height:1.6;text-align:left;margin-top:10px }
.focusArt .pills { justify-content:center;gap:4px }
.focusArt .pills button { padding:4px 8px }
.perform { margin:12px auto 0 }
.showItems { display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:7px;align-content:start }
.showItems button,.locations button { border-radius:3px;background:#2b3851;box-shadow:inset 0 0 0 1px var(--line) }
.showItems button { display:grid;place-items:center;align-content:center;gap:6px;min-height:101px;padding:5px;font-size:12px }
.showItems button>.art { width:58px }
.showItems button[aria-pressed=true],.locations button[aria-pressed=true] { box-shadow:inset 0 0 0 2px var(--gold);background:#4c4351;color:var(--gold) }
@media(max-width:760px){
  .illustrations { grid-template-columns:1fr }
  .illustrations .locations { max-height:38svh }
  .maps select { display:block;width:100%;flex:1;min-width:0 }
  .locations,.maps h2 { display:none }
  .maps { display:flex;flex-direction:row-reverse;align-items:center;gap:10px;padding:10px }
  .setting { border:0;padding:0;margin:0;gap:6px;font-size:12px }
  .mapBook,.catalog { display:flex;flex-direction:column;gap:10px }
  .mapBook>* { width:100% }
  .bookWrap>.pills { display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px }
  .bookWrap>.pills button { min-width:0;padding:5px;min-height:34px }
  .catalog,.panorama { padding:10px }
  .showItems { grid-template-columns:repeat(4,minmax(0,1fr));gap:4px }
  .showItems button>.art { width:40px }
  .showItems button { min-height:74px }
  .focusArt { display:flex;align-items:center;width:100%;background:var(--slate);top:0;z-index:4;text-align:left;padding:8px }
  .focusArt>.art { width:25%;max-width:115px }.focusArt p { font-size:12px;margin:2px auto }
  .focusArt .pills { justify-content:start;margin:4px 0 0 }
  .focusArt .pills button { font-size:12px;min-height:30px;padding:3px 7px }
  .perform { margin:5px 0 0;font-size:12px;min-height:30px }
  .topBar .btn { padding-inline:8px;font-size:12px }
  h1 { font-size:19px }
}
</style>
