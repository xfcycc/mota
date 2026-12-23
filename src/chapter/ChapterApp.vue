<script setup lang="ts">
import { computed, watch } from 'vue'
import { provideSession, type Panel } from './session'
import { jobIcon } from './icons'
import { jobs, pets } from './content/jobs'
import { items } from './content/items'
import { relics } from './relics'
import { scenery } from './places'
import { fieldSound, unlockBattleAudio } from '../battle/audio'
import { useChapterMusic } from './music'
import RoyalScene from '../battle/RoyalScene.vue'
import { taken } from './model'
import { keyColors, residentPosition } from './world'
import { isOrdinary, sites } from './content/tower'
import { chats } from './content/dialogue'
import { residentId, residentPresent } from './residents'
import Art from './Art.vue'
import Encounter from './Encounter.vue'
import Board from './Board.vue'
import Adventure from './Adventure.vue'
import Character from './Character.vue'
import Services from './Services.vue'
import Archive from './Archive.vue'
import Combat from './Combat.vue'
import RelicChoice from './RelicChoice.vue'
import Journal from './Journal.vue'
import './style.css'
import './camp.css'

const {
  atTitle,begin,run,stats,job,progress,freePoints,objective,panel,open,close,toast,levelNotice,warning,question,confirmAction,
  prefs,conversation,present,atDesk,select,commit,focus,enemyId,paused,pause,skip,scene,royal,finishRoyal,voice,
}=provideSession()
const {syncMusic,musicTitle}=useChapterMusic(prefs,scene,voice.busy)
const menu: { to:Panel; name:string; icon:string }[]=[
  {to:'character',name:'角色',icon:'face'}, {to:'bag',name:'背包',icon:'bag'},
  {to:'gear',name:'装备',icon:'shield'}, {to:'skills',name:'技能',icon:'book'},
  {to:'pets',name:'伙伴',icon:'moth'}, {to:'fly',name:'飞行',icon:'wing'},
  {to:'manual',name:'手册',icon:'manual'},{to:'records',name:'战报',icon:'notes'},
]
const names:Record<Panel,string>={
  mentor:'职业传授',journey:'探索线索',
  shop:'商店',sell:'装备回收',forge:'传说升阶',skills:'技能编排',gear:'装备',
  bag:'背包',character:'角色',pets:'驿站换伴',inn:'月见旅馆',fly:'楼层与飞行',manual:'怪物手册',
  enemy:'敌情',collection:'万界志',battle:'战斗',records:'最近战报',relic:'万界遗物 · 三选一',archives:'存读档',
  settings:'游戏设置',help:'冒险指南',ending:'第一章完成',defeat:'挑战失败',
  chronicle:'剧情回顾 · 余烬王国',
}
const topics=computed(()=>{
  if (!panel.value || !['mentor','inn','shop'].includes(panel.value)) return []
  if (focus.value==='f1.s' && !residentPresent(run.value,focus.value)) return []
  return chats[residentId(focus.value)]?.exchanges
})
const title=computed(()=>{
  if (!panel.value) return ''
  if (panel.value==='enemy' && enemyId.value) return sites[enemyId.value].title
  return names[panel.value]
})
const colorStats=[['sword','物攻','atk'],['staff','法攻','mag'],['shield','防御','def'],['coin','金币','gold']] as const
const canClose=computed(()=>!['battle','relic'].includes(panel.value??''))
const wide=computed(()=>['relic','gear','skills','manual','collection','fly','character'].includes(panel.value??''))
function showMenu(to:Panel) {
  if (run.value.job===null && !['collection','help','settings','archives'].includes(to)) {
    commit('请先拜师，获得自己的职业')
    return
  }
  open(to)
}
function directions() {
  const g=run.value
  if (g.job!==null) open('journey')
  else if (g.scene==='hall') select(residentPosition(g,'hall.E'))
  else atDesk()
}
function tapSound(e:MouseEvent) {
  unlockBattleAudio()
  syncMusic()
  const button=(e.target as Element).closest('button')
  if (button && !royal.value && !button.matches('.cell,.combat-volume') && !button.disabled) fieldSound('tap')
}
watch([panel,question,conversation],()=>{
  document.body.classList.toggle('has-modal',!!(panel.value||question.value||conversation.value))
},{flush:'post'})
</script>

<template>
<div class="kingdom" :class="{inCamp:scene.key==='f2',inConversation:conversation}" :style="scenery(scene.key)" @pointerdown.capture="unlockBattleAudio" @click.capture="tapSound">
  <div class="worldBackdrop" aria-hidden="true"></div>
  <main v-if="atTitle" class="startScreen" :style="scenery('f1')">
    <h1>烬石魔塔</h1>
    <p>第一章　余烬王国</p>
    <button class="primary" @click="begin">开始游戏</button>
  </main>
  <div v-else class="gameWrap" :inert="!!panel||!!question||!!conversation">
    <header class="topBar">
      <div class="brand">
        <Art kind="tower"/><div><strong>烬石魔塔</strong><small>第一章　余烬王国</small></div>
      </div>
      <div class="toolbar">
        <button class="btn" @click="open('collection')"><Art kind="book"/>万界志</button>
        <button class="btn" @click="open('archives')"><Art kind="journal"/>存读档</button>
        <button class="btn gearBtn" aria-label="设置" @click="open('settings')"><Art kind="settings"/></button>
      </div>
    </header>
    <p v-if="warning" class="warning">{{ warning }}</p>
    <main class="gameLayout">
      <aside v-if="run.job!==null" class="profile panel">
        <button class="profileHero" @click="open('character')">
          <Art :kind="jobIcon(run.job)"/>
          <span><b>{{ run.name }}</b><small>{{ run.victory?'余烬之王 · ':'' }}{{ job.title }}</small></span>
        </button>
        <div class="healthStat">
          <div class="between"><span class="withIcon"><Art kind="heart"/>生命</span><b>{{ run.hp }} / {{ stats.max }}</b></div>
          <div class="meter"><i :style="{width:run.hp/stats.max*100+'%'}"></i></div>
          <div class="between experience">
            <span>{{ progress.level }} 级</span>
            <span>{{ progress.needed?'历练 '+progress.current+' / '+progress.needed:'本章满级' }}</span>
          </div>
          <div class="meter xp"><i :style="{width:progress.needed?progress.current/progress.needed*100+'%':'100%'}"></i></div>
        </div>
        <div class="overviewStats">
          <div v-for="[icon,label,key] in colorStats" :key="key">
            <Art :kind="icon"/><span>{{ label }}</span><b>{{ key==='gold'?run.gold:stats[key] }}</b>
          </div>
        </div>
        <div class="keyCounts">
          <span v-for="color in keyColors" :key="color" :class="color" :aria-label="items[color].name+' '+(run.bag[color]||0)">
            <Art :kind="color"/>{{ run.bag[color]||0 }}
          </span>
        </div>
        <button v-if="run.relics.length" class="heldRelics" @click="open('character')">
          <span>遗物</span>
          <Art v-for="id in run.relics" :key="id" :kind="relics[id].icon" :title="relics[id].name"/>
          <b>{{run.relics.length===1?relics[run.relics[0]].name:run.relics.length+' 件'}}</b>
        </button>
        <div class="leftFoot">
          <button class="companion" @click="open('pets')">
            <Art :kind="run.pet==='lamp'?'moth':'pet'"/><span><small>同行伙伴</small>{{ run.pet?pets[run.pet].name:'驿站换伴' }}</span><span>›</span>
          </button>
          <button v-if="freePoints" class="skillPoint" @click="open('character')">自由属性点 · {{ freePoints }}</button>
          <button v-if="run.points" class="skillPoint" @click="open('skills')">可用技能点 · {{ run.points }}</button>
        </div>
      </aside>
      <aside v-else class="profile panel newcomer">
        <div class="profileHero"><Art kind="traveler"/><span><b>新冒险者</b><small>停战节 · {{ scene.name }}</small></span></div>
        <div class="mentorList">
          <button @click="directions">
            <Art kind="clerk"/><span><b>{{ scene.key==='hall'?'找贝蒂聊聊':'贝蒂的便笺' }}</b><small>{{ run.preference===null?'听听她的推荐':'想学'+jobs[run.preference].style }}</small></span><span>›</span>
          </button>
          <button v-if="run.preference!==null && scene.key!=='f1'" @click="select(sites[scene.key+'.X'].pos)">
            <Art kind="exit"/><span><b>出门找人</b><small>{{ sites[scene.key+'.X'].title }}</small></span><span>›</span>
          </button>
          <button @click="open('help')"><Art kind="manual"/><span><b>冒险指南</b><small>操作与玩法</small></span><span>›</span></button>
        </div>
      </aside>

      <Board/>

      <aside class="rightRail">
        <button class="questChip panel" @click="directions" :title="run.job===null?'贝蒂的推荐':'职业传承与珍宝线索'">
          <strong><Art kind="map"/>{{ objective.title }}</strong>
          <span>{{ objective.note }}</span>
          <i aria-hidden="true">›</i>
        </button>
        <section class="menuBox panel" v-if="run.job!==null">
          <nav class="gameMenu" aria-label="冒险菜单">
            <button v-for="link in menu" :key="link.to" @click="showMenu(link.to)">
              <Art :kind="link.icon"/><span>{{ link.name }}</span>
              <i v-if="link.to==='character' && freePoints">{{ freePoints }}</i>
              <i v-if="link.to==='skills' && run.points">{{ run.points }}</i>
              <i v-if="link.to==='gear' && run.flags.newGear">新</i>
            </button>
          </nav>
          <label class="setting compact">
            <span>跳过普通战演出</span>
            <input v-model="prefs.quick" type="checkbox"/>
          </label>
          <button class="textButton" @click="open('help')">冒险指南</button>
        </section>
        <section v-else class="welcomeNote panel">
          <div class="postcard"><Art kind="letter"/></div>
          <h2>停战节一日游</h2>
          <p>船票、午餐、下午茶，全包。海报最底下还有一行小字。<br>「每位旅客请带一名新手。」</p>
          <button class="primary" @click="open('chronicle')">回顾见闻</button>
        </section>
      </aside>
    </main>
  </div>
  <Encounter v-if="conversation"/>
  <RoyalScene v-if="royal" :cut="royal.cut" :from="royal.from" :player="run.name" :voice="voice"
    :broken="taken(run,'f8.S')" @done="finishRoyal"/>
  <div v-if="panel" v-show="!conversation && !royal" class="veil" @click.self="close">
    <!-- 从万界志打开主线时保留原来的见闻页签。 -->
    <section :key="panel==='chronicle'?'collection':panel==='mentor'?panel+run.job:panel" class="modal panel" :class="[panel,{wide}]" role="dialog" aria-modal="true" :aria-label="title" :inert="!!question">
      <header class="capBar">
        <div v-if="panel==='battle'" class="arenaControls">
          <h2>{{scene.floor}}F <span>{{scene.name}}</span></h2>
          <div class="pills" aria-label="战斗速度">
            <button v-for="v in [1,2,4]" :key="v" :aria-pressed="prefs.speed===v" @click="prefs.speed=v">{{v}}×</button>
          </div>
          <template v-if="run.battle">
            <button class="btn small" @click="pause">{{paused?'继续战斗':'暂停'}}</button>
            <button v-if="isOrdinary(sites[enemyId])" class="btn small" @click="skip">跳过演出</button>
          </template>
        </div>
        <div v-else><small>余烬王国　/　{{ scene.floor }}F</small><h2>{{ title }}</h2></div>
        <button v-if="canClose" class="close" aria-label="返回" @click="close">×</button>
        <button v-else-if="panel==='battle' && run.battle && paused" class="small" @click="open('archives',true)">存读档</button>
      </header>
      <div class="modalBody">
        <Adventure v-if="['mentor','journey','ending','defeat'].includes(panel)"/>
        <Character v-else-if="['bag','gear','skills','character'].includes(panel)"/>
        <Services v-else-if="['shop','sell','pets','inn','forge'].includes(panel)"/>
        <Combat v-else-if="['battle','enemy','manual','records'].includes(panel)"/>
        <RelicChoice v-else-if="panel==='relic'" :key="run.relics.length"/>
        <Archive v-else-if="panel==='archives'"/>
        <Journal v-else :music-title="musicTitle"/>
        <button v-for="topic in topics" :key="topic.title" class="entry" @click="present([topic])">
          <span class="between">闲聊 · {{ topic.title }}<span>›</span></span>
        </button>
      </div>
    </section>
  </div>
  <div v-if="question" class="veil confirmation" @click.self="question=undefined">
    <section class="modal panel" role="alertdialog" aria-modal="true" :aria-label="question.title">
      <h2>{{ question.title }}</h2>
      <p class="prose">{{ question.body }}</p>
      <div class="actions"><button class="btn" @click="question=undefined">取消</button><button class="primary" @click="confirmAction">{{ question.label }}</button></div>
    </section>
  </div>
  <Transition name="toast">
    <div v-if="toast && !conversation" :key="toast" class="toast" role="status">
      <template v-if="levelNotice"><Art kind="crest"/>{{ levelNotice }}</template>
      <template v-else>{{ toast }}</template>
    </div>
  </Transition>
</div>
</template>
