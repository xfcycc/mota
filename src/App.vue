<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import Sprite from './Sprite.vue'
import ChibiArt from './ChibiArt.vue'
import PixelLandscape from './PixelLandscape.vue'
import CloudLandscape from './CloudLandscape.vue'
import UiIcon from './UiIcon.vue'
import BattleStage from './battle/BattleStage.vue'
import { unlockBattleAudio } from './battle/audio'
import type { Beat } from './battle/motion'
import { consume, duel, enemies, floors, keys, names, newGame, route, step, tile, type Game } from './game'

type RecordSlot={ time:number, game:Game }
type Panel=''|'battle'|'slots'|'victory'|'restart'
const prefix='ember-keep-v1-'
const styles=[
  {id:'pixel',name:'像素风',icon:'H'},
  {id:'mix',name:'像素 + Q版',icon:'s'},
  {id:'chibi',name:'纯 Q版',icon:'H'}
] as const
/** 单独保存显示偏好，重开、存读档和切换画风互不影响。 */
function savedStyle(){
  try {
    const id=localStorage.getItem(prefix+'style')
    return styles.find(style=>style.id===id)?.id??'mix'
  } catch {return 'mix'}
}
const artStyle=ref(savedStyle())
provide('artStyle',artStyle)
watch(artStyle,id=>{
  try {localStorage.setItem(prefix+'style',id)}
  catch {notify('画风已切换，本次选择仅在当前页面生效。')}
})
/** 从本机读取带时间的存档，空位返回 null。 */
function read(key:string):RecordSlot|null {
  try {
    const slot:RecordSlot|null=JSON.parse(localStorage.getItem(prefix+key)??'null')
    if(slot) slot.game.red??=0
    return slot
  } catch {return null}
}
const game=ref<Game>(read('auto')?.game??newGame())
const slots=ref([1,2,3].map(n=>read(String(n))))
const panel=ref<Panel>(''), dialog=ref<HTMLDialogElement>()
const path=ref<number[]>([]), note=ref('点击地面移动，点击怪物预览战斗。')
const target=ref(0), foe=ref('s'), running=ref(false), heroHp=ref(0), foeHp=ref(0)
const arena=ref<InstanceType<typeof BattleStage>>()
const plan=computed(()=>duel(game.value,foe.value))
const map=computed(()=>Array.from({length:121},(_,p)=>tile(game.value,p)))
const floor=computed(()=>floors[game.value.floor])
const stats=[['heart','生命','hp'],['sword','攻击','atk'],['shield','防御','def']] as const
let walkTimer:number|undefined, hitTimer:number|undefined
const toast=ref('')
let toastTimer:number|undefined
/** 显示事件文字一秒；下一个事件替换当前提示并重新计时。 */
function notify(message:string){
  note.value=message
  toast.value=message
  window.clearTimeout(toastTimer)
  toastTimer=window.setTimeout(()=>{toast.value=''},1000)
}
/** 将当前完整状态写入指定档位，返回成功保存的快照。 */
function write(key:string) {
  const snapshot={time:Date.now(),game:JSON.parse(JSON.stringify(game.value)) as Game}
  try {localStorage.setItem(prefix+key,JSON.stringify(snapshot));return snapshot}
  catch {notify('本机存储不可用，进度尚未保存。');return null}
}
/** 取消未执行的步伐。 */
function stop(){window.clearTimeout(walkTimer);path.value=[]}
/** 打开指定面板，同时中止行走。 */
function open(p:Panel){stop();panel.value=p}
watch(panel,p=>{if(p&&!dialog.value?.open)dialog.value?.showModal();else if(!p)dialog.value?.close()},{flush:'post'})
/** 结算路径上的相邻格，遇怪时转入预览。 */
function move(p:number){
  const g=game.value,t=tile(g,p)
  if(enemies[t]){
    foe.value=t;target.value=p;heroHp.value=g.hp;foeHp.value=enemies[t].hp
    open('battle');return
  }
  const before=g.pos,oldFloor=g.floor
  const message=step(g,p)
  if(message) notify(message)
  if(g.pos!==before || g.floor!==oldFloor) write('auto')
}
/** 逐格消耗当前路径，并保留键盘随时接管的机会。 */
function advance(){
  const p=path.value.shift()
  if(p===undefined)return
  move(p)
  if(path.value.length)walkTimer=window.setTimeout(advance,115)
}
/** 为点选的地图格规划路径，途中避开对象。 */
function select(p:number){
  if(panel.value||game.value.won)return
  stop()
  if(tile(game.value,p)==='#')return
  const found=route(game.value,p)
  if(!found){notify('路线受阻，请先处理沿途的门、道具或怪物。');return}
  path.value=found;advance()
}
function impact(beat:Beat){
  const hp=beat.side==='hero'?foeHp:heroHp
  hp.value-=beat.damage??0
}
/** 三层试玩按原预览交替攻击。只在最后一次命中后提交结果。 */
async function fight(){
  if(running.value||!plan.value.allowed)return
  unlockBattleAudio()
  running.value=true
  const {hit,counter,loss}=plan.value
  const beats:Beat[]=[]
  for(let hp=foeHp.value;hp>0;hp-=hit){
    beats.push({side:'hero',cue:hp<=hit?'heavy':'slash',label:hp<=hit?'重斩':'普通攻击',damage:Math.min(hp,hit)})
    if(hp>hit) beats.push({side:'foe',cue:foe.value==='s'?'hit':foe.value==='X'?'fire':'slash',label:names[foe.value],damage:counter,guarded:counter===0})
  }
  if(!await arena.value!.play(beats))return
  hitTimer=window.setTimeout(()=>{
    const g=game.value
    g.hp-=loss;consume(g,target.value);g.won=foe.value==='X'
    notify('击败'+names[foe.value]+'，损失 '+loss+' 生命。')
    write('auto');running.value=false;panel.value=g.won?'victory':''
  },200)
}
/** 保存或读取指定手动档位。 */
function slotAction(i:number,save:boolean){
  if(save){
    const snapshot=write(String(i+1))
    if(snapshot){slots.value[i]=snapshot;notify('已保存至档位 '+(i+1))}
  }else if(slots.value[i]){
    game.value=JSON.parse(JSON.stringify(slots.value[i]!.game))
    notify('已读取档位 '+(i+1));write('auto')
  }
  panel.value=''
}
/** 重置当前冒险并保留手动存档。 */
function restart(){game.value=newGame();notify('重新踏入余烬门厅。');write('auto');panel.value=''}
/** 分发键盘移动、停止和战斗确认。 */
function key(e:KeyboardEvent){
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(panel.value){
    if(e.key==='Enter'&&panel.value==='battle'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();fight()}
    return
  }
  if(e.key==='Escape'){stop();return}
  const d:Record<string,number>={arrowup:-11,w:-11,arrowdown:11,s:11,arrowleft:-1,a:-1,arrowright:1,d:1}
  const delta=d[e.key.toLowerCase()]
  if(delta!==undefined&&!game.value.won){e.preventDefault();stop();move(game.value.pos+delta)}
}
onMounted(()=>window.addEventListener('keydown',key))
onUnmounted(()=>{window.removeEventListener('keydown',key);stop();window.clearTimeout(hitTimer);window.clearTimeout(toastTimer)})
</script>
<template>
<div class="game" :class="artStyle">
  <ChibiArt/>
  <CloudLandscape v-if="artStyle==='chibi'"/>
  <PixelLandscape v-else/>
  <header class="top">
    <div class="brand"><UiIcon kind="tower"/><div>烬石魔塔<small>EMBER KEEP</small></div></div>
    <div class="styles" role="group" aria-label="切换画风">
      <button v-for="style in styles" :key="style.id" :aria-pressed="artStyle===style.id" @click="artStyle=style.id">
        <Sprite :kind="style.icon" :style-id="style.id"/>{{style.name}}
      </button>
    </div>
    <button class="archive" @click="open('slots')"><UiIcon kind="save"/>存读档</button>
  </header>
  <main>
    <section class="mapBox panel">
      <h1><span>{{game.floor+1}}F</span>{{floor.name}}</h1>
      <div class="board" role="group" aria-label="魔塔地图">
        <button v-for="(t,p) in map" :key="p" tabindex="-1"
          :aria-label="(p===game.pos?'余烬骑士':names[t])+'，第'+(Math.floor(p/11)+1)+'行第'+(p%11+1)+'列'"
          :title="p===game.pos?'余烬骑士':names[t]" :class="['tile',t==='#'?'wall':'ground',{
            trail:path.includes(p),here:p===game.pos, moss:t==='#'&&(map[p-11]!=='#'||p%4===0),
            shade:t!=='#'&&map[p-11]==='#',enemy:enemies[t]
          }]" @click="select(p)">
          <Sprite v-if="p===game.pos" kind="H"/>
          <Sprite v-else-if="t==='#' && [2,8,44,76,112,118].includes(p)" kind="T" class="torch"/>
          <Sprite v-else-if="t!=='.'&&t!=='#'" :kind="t"/>
        </button>
      </div>
      <div class="status" aria-live="polite"><UiIcon kind="chat"/>{{note}}</div>
    </section>
    <aside>
      <section class="player panel">
        <div class="portrait"><Sprite kind="H"/><h2>余烬骑士</h2></div>
        <div class="stats">
          <div v-for="[icon,label,key] in stats" :key="key" :aria-label="label+' '+game[key]">
            <Sprite :kind="icon"/><span>{{label}}</span><b>{{game[key]}}</b>
          </div>
        </div>
        <div class="keys">
          <span v-for="key in keys" :key="key.item" :class="key.color" :title="names[key.item]" :aria-label="names[key.item]+' '+game[key.color]">
            <Sprite :kind="key.item"/><b>{{game[key.color]}}</b>
          </span>
        </div>
      </section>
      <section class="progress panel">
        <h2><UiIcon kind="flag"/>攀塔进度</h2>
        <div v-for="(f,i) in floors" :key="f.name" class="floor" :class="{active:i===game.floor}">
          <em>{{i+1}}F</em>{{f.name}}<small v-if="game.floor===i">{{game.won?'已通关':'当前'}}</small>
        </div>
        <button v-if="game.won" class="gold" @click="open('victory')">查看通关结果</button>
      </section>
      <div class="help"><kbd>W A S D</kbd> / <kbd>方向键</kbd> 逐格移动</div>
    </aside>
  </main>
<dialog ref="dialog" @cancel.prevent="!running&&(panel='')">
<template v-if="panel==='battle'"><div class="cap">ENCOUNTER</div><h2>{{ running?'交战中':'战斗预览' }}</h2>
<BattleStage ref="arena" :pixel="artStyle==='pixel'" @impact="impact">
  <template #hero><Sprite kind="H"/></template>
  <template #foe><Sprite :kind="foe"/></template>
</BattleStage>
<div class="arena"><div v-for="side in ['hero','foe']" :class="['fighter',side]"><strong>{{ side==='hero'?'余烬骑士':names[foe] }}</strong><div class="bar"><i :style="{width:100*(side==='hero'?heroHp/game.hp:foeHp/enemies[foe].hp)+'%'}"/></div><small>生命 {{side==='hero'?heroHp:foeHp}} / {{side==='hero'?game.hp:enemies[foe].hp}}</small></div></div>
<p>敌方攻击 {{enemies[foe].atk}} · 防御 {{enemies[foe].def}}</p>
<p>{{Number.isFinite(plan.loss)?'预计损血 '+plan.loss+'　·　战后生命 '+Math.max(0,game.hp-plan.loss):'攻击不足，无法破防'}}</p>
<div class="actions"><button autofocus class="gold" :disabled="running||!plan.allowed" @click="fight">{{running?'交战中':plan.allowed?'发起攻击':'无法战胜'}}</button><button :disabled="running" @click="panel=''">返回</button></div></template>
<template v-if="panel==='slots'"><div class="cap">ARCHIVES</div><h2>冒险存档</h2><p>三个手动档位保存在此浏览器，刷新会自动续玩。</p>
<div class="slot" v-for="(s,i) in slots"><em>0{{i+1}}</em><div><b>{{s?(s.game.won?'已通关':floors[s.game.floor].name):'空档位'}}</b><small v-if="s">生命 {{s.game.hp}} · {{new Date(s.time).toLocaleString('zh-CN')}}</small></div><button @click="slotAction(i,true)">{{s?'覆盖':'保存'}}</button><button :disabled="!s" @click="slotAction(i,false)">读取</button></div>
<div class="actions"><button @click="open('restart')">重新开始</button><button class="gold" @click="panel=''">返回游戏</button></div></template>
<template v-if="panel==='victory'"><div class="cap">VICTORY</div><h2>灰冠已落，魔塔通关</h2><p>你击败了第三层的灰冠魔王，剩余生命 {{game.hp}}。</p><div class="actions"><button class="gold" @click="open('slots')">存读档</button><button @click="panel=''">返回地图</button></div></template>
<template v-if="panel==='restart'"><h2>重新进入魔塔？</h2><p>将重置当前自动进度，三个手动档位会保留。</p><div class="actions"><button class="gold" @click="restart">重新开始</button><button @click="open('slots')">返回</button></div></template>
<div id="dialog-feedback"></div>
</dialog>
<Teleport v-if="toast" to="#dialog-feedback" :disabled="!panel"><div class="event-toast" aria-hidden="true">{{toast}}</div></Teleport>
</div>
</template>
