<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { provideSession, type Panel } from './session'
import { jobIcon } from './icons'
import { jobs } from './content/jobs'
import { items } from './content/items'
import { relics } from './relics'
import { scenery } from './places'
import { fieldSound, unlockBattleAudio } from '../battle/audio'
import { useChapterMusic } from './music'
import { royalCue, score } from '../battle/royalMusic'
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
import Notebook from './Notebook.vue'
import ChapterNotices from './ChapterNotices.vue'
import Journal from './Journal.vue'
import StudioMenu from './StudioMenu.vue'
import './style.css'
import './camp.css'

const {
  atTitle,openingTitle,run,stats,job,progress,freePoints,objective,panel,open,close,toast,levelNotice,warning,question,confirmAction,
  prefs,conversation,present,atDesk,localStories,caseTopics,paperBird,select,commit,focus,enemyId,paused,pause,skip,scene,royal,finishRoyal,voice,fight,
}=provideSession()
const theater=ref<InstanceType<typeof RoyalScene>>()
// 结算会比最后一招的画面早到。以正在展示的战斗和镜头为准，避免提前进入案后音乐。
const musicCue=computed(()=>{
  if (scene.value.floor!==10) return
  if (royal.value) return theater.value?.musicCue ?? royalCue(royal.value.cut,-1)
  if (fight.value) return score.fight
  return run.value.victory ? score.aftermath : score.explore
})
const musicPaused=computed(()=>!!musicCue.value && (royal.value ? theater.value?.musicPaused : paused.value)===true)
const {syncMusic,musicTitle}=useChapterMusic(prefs,scene,voice.busy,musicCue,musicPaused)
const menu: { to:Panel; name:string; icon:string }[]=[
  {to:'character',name:'角色',icon:'traveler'}, {to:'bag',name:'背包',icon:'bag'},
  {to:'gear',name:'装备',icon:'shield'}, {to:'skills',name:'技能',icon:'book'},
  {to:'fly',name:'飞行',icon:'wing'},
  {to:'manual',name:'手册',icon:'manual'},{to:'records',name:'战报',icon:'notes'},
]
const names:Record<Panel,string>={
  mentor:'职业传授',journey:'探索线索',
  shop:'商店',sell:'装备回收',forge:'传说升阶',skills:'技能编排',gear:'装备',
  bag:'背包',character:'角色',inn:'月见旅馆',fly:'楼层与飞行',manual:'怪物手册',
  enemy:'敌情',collection:'万界志',battle:'战斗',records:'最近战报',relic:'万界遗物 · 三选一',archives:'存读档',
  settings:'游戏设置',help:'冒险指南',ending:'第一章完成',defeat:'挑战失败',
  chronicle:'侦探手记',
}
const topics=computed(()=>{
  if (!panel.value || !['mentor','inn','shop'].includes(panel.value)) return []
  if (focus.value==='f1.s' && !residentPresent(run.value,focus.value)) return []
  return chats[residentId(focus.value)]?.exchanges
})
const title=computed(()=>{
  if (!panel.value) return ''
  if (atTitle.value && panel.value==='archives') return '读取存档'
  if (panel.value==='enemy' && enemyId.value) return sites[enemyId.value].title
  return names[panel.value]
})
const colorStats=[['sword','物攻','atk'],['staff','法攻','mag'],['shield','防御','def'],['coin','金币','gold']] as const
const canClose=computed(()=>!['battle','relic'].includes(panel.value??''))
const wide=computed(()=>['chronicle','relic','gear','skills','manual','collection','fly','character'].includes(panel.value??''))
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
  <div v-if="!atTitle" class="worldBackdrop" aria-hidden="true"></div>
  <StudioMenu v-if="atTitle" v-show="!openingTitle" :inert="!!panel||!!question||!!conversation"/>
  <div v-else class="gameWrap" :inert="!!panel||!!question||!!conversation">
    <header class="topBar">
      <div class="brand">
        <Art kind="tower"/><strong>异常侦探见闻录</strong>
      </div>
      <div class="toolbar">
        <button class="btn" @click="open('chronicle')">侦探手记</button>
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
          <span><b>{{ run.name }}</b><small>{{ run.victory?'私家侦探 · ':'' }}{{ job.title }}</small></span>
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
        <div v-if="freePoints || run.points" class="leftFoot">
          <button v-if="freePoints" class="skillPoint" @click="open('character')">自由属性点 · {{ freePoints }}</button>
          <button v-if="run.points" class="skillPoint" @click="open('skills')">可用技能点 · {{ run.points }}</button>
        </div>
      </aside>
      <aside v-else class="profile panel newcomer">
        <div class="profileHero"><Art kind="traveler"/><span><b>{{run.name}}</b><small>停战节 · {{ scene.name }}</small></span></div>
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
        <button class="questChip panel" @click="directions" :title="run.job===null?'贝蒂的推荐':'十界奇案、职业传承与珍宝线索'">
          <strong><Art :kind="paperBird?'letter':'map'"/>{{ objective.title }}</strong>
          <span>{{ objective.note }}</span>
          <i aria-hidden="true">›</i>
        </button>
        <section class="menuBox panel" v-if="run.job!==null">
          <nav class="gameMenu" aria-label="冒险菜单">
            <button v-for="link in menu" :key="link.to" @click="showMenu(link.to)">
              <Art :kind="link.to==='character'?jobIcon(run.job):link.icon"/><span>{{ link.name }}</span>
              <i v-if="link.to==='character' && freePoints">{{ freePoints }}</i>
              <i v-if="link.to==='skills' && run.points">{{ run.points }}</i>
              <i v-if="link.to==='gear' && run.flags.newGear">新</i>
            </button>
            <button v-if="run.visited.includes('f2')" @click="open('journey')"><Art kind="clipboard"/><span>奇案</span></button>
          </nav>
          <label class="setting compact">
            <span>跳过普通战演出</span>
            <input v-model="prefs.quick" type="checkbox"/>
          </label>
          <button class="textButton" @click="open('help')">冒险指南</button>
        </section>
        <section v-else class="welcomeNote panel">
          <div class="postcard"><Art kind="letter"/></div>
          <h2>今天的委托</h2>
          <p>替老陆学门真本事。<br>学费付过了，挑个合眼缘的外地老师。</p>
          <button class="primary" @click="open('chronicle')">翻开手记</button>
        </section>
      </aside>
    </main>
  </div>
  <ChapterNotices/>
  <Encounter v-if="conversation"/>
  <RoyalScene v-if="royal" ref="theater" :key="royal.cut" :cut="royal.cut" :job="run.job??0" :from="royal.from" :player="run.name" :voice="voice"
    :start-paused="royal.startPaused" :broken="taken(run,'f8.S')" @done="finishRoyal"/>
  <div v-if="panel" v-show="!conversation && !royal" class="veil" @click.self="close">
    <section :key="panel==='mentor'?panel+run.job:panel" class="modal panel" :class="[panel,{wide}]" role="dialog" aria-modal="true" :aria-label="title" :inert="!!question">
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
        <div v-else><small v-if="atTitle">余烬王国　/　侦探工作室</small><small v-else>余烬王国　/　{{ scene.floor }}F</small><h2>{{ title }}</h2></div>
        <button v-if="canClose" class="close" aria-label="返回" @click="close">×</button>
        <button v-else-if="panel==='battle' && run.battle && paused" class="small" @click="open('archives',true)">存读档</button>
      </header>
      <div class="modalBody">
        <template v-if="panel==='shop'||panel==='inn'">
          <button v-for="t in caseTopics()" :key="t.label" class="entry itemLine" @click="t.action">
            <Art v-if="t.icon" :kind="t.icon"/><span><small>十界奇案 · {{ t.hint }}</small><b>{{ t.label }} ›</b></span>
          </button>
        </template>
        <Adventure v-if="['mentor','journey','ending','defeat'].includes(panel)"/>
        <Character v-else-if="['bag','gear','skills','character'].includes(panel)"/>
        <Services v-else-if="['shop','sell','inn','forge'].includes(panel)"/>
        <Combat v-else-if="['battle','enemy','manual','records'].includes(panel)"/>
        <RelicChoice v-else-if="panel==='relic'" :key="run.relics.length"/>
        <Archive v-else-if="panel==='archives'"/>
        <Notebook v-else-if="panel==='chronicle'"/>
        <Journal v-else :music-title="musicTitle"/>
        <template v-if="panel==='shop'">
          <button v-for="topic in localStories(present)" :key="topic.label" class="entry" @click="topic.action">
            <span class="between">{{ topic.label }}<span>›</span></span>
          </button>
        </template>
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
