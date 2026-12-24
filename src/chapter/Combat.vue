<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import Art from './Art.vue'
import BattleStage from '../battle/BattleStage.vue'
import DuelMeters from '../battle/DuelMeters.vue'
import FoeSprite from '../battle/FoeSprite.vue'
import type { Beat } from '../battle/motion'
import { useSession } from './session'
import { experienceFor, foeOf, foeMap, foes, phases, throneForms, throneThresholds, throneWatch } from './content/enemies'
import { levelReward } from './inventory'
import { isEnemy, isOrdinary, sites, siteKey, type Site } from './content/tower'
import { battleItems, items, statKeys, statNames, tonicShield } from './content/items'
import { pathLabels, presetNames, skills, skillText } from './content/jobs'
import { enemyStats, growthReward, rewardFor } from './combat'
import { inAura, threats } from './world'
import { affixesOf } from './affixes'
import AffixList from './AffixList.vue'
import { furyText, hasRelic, relics } from './relics'
import { has, type Skill } from './model'
import { jobIcon, skillIcon } from './icons'
import { enemyArt, enemyRank } from './visuals'
const {
  run:g,panel,stats,enemyId,item,inspectEnemy,open,close,at,preparing,challenge,fight:b,paused,
  prefs,job,book,scene,commit,stage,bars,battleImpact,playing,scouting,toggleScouting,scouted,
}=useSession()
const entry=computed(()=>sites[enemyId.value])
const identified=computed(()=>scouted(enemyId.value))
const canAnimate=typeof Path2D==='function' && typeof Image==='function' && typeof window.matchMedia==='function'
const foe=computed(()=>foeOf(entry.value))
const profile=computed(()=>enemyStats(g.value,entry.value,panel.value==='battle'?b.value?.kind:undefined))
const royalStages=throneForms.map((id,i)=>({
  name:phases[i], power:throneWatch.power[i], stats:foes[id].stats,
  threshold:i===0?'开场':'生命 ≤ '+Math.floor(foes[id].stats.max*throneThresholds[i-1]),
}))
const growth=computed(()=>growthReward(entry.value)?.label)
const traits=computed(()=>affixesOf(g.value,entry.value))
const experience=computed(()=>experienceFor(entry.value))
const promotion=computed(()=>levelReward(g.value,experience.value))
const known=computed(()=>book.secrets.includes(foeMap[enemyId.value]))
const abilities=computed(()=>{
  return threats(g.value,scene.value).filter(t=>t.sources.includes(enemyId.value)).map(t=>{
    if (t.aura) return t.title
    const labels=t.cells.map(pos=>'（'+(pos%scene.value.width+1)+'，'+(Math.floor(pos/scene.value.width)+1)+'）')
    return t.title+' '+labels.join('')+(t.rate?'，每次损失当前生命 8%':'，每格 '+t.damage+' 生命')
  })
})
const resources=computed(()=>battleItems.filter(k=>has(g.value,k)))
function priority(o:Site) {
  if (o.role==='chief'||o.kind==='boss') return 0
  if (o.role==='sentry'||o.kind==='elite') return 1
  return 2
}
const here=computed(()=>scene.value.sites.filter(o=>isEnemy(o)&&!g.value.removed[o.id])
  .sort((a,b)=>priority(a)-priority(b)||a.pos-b.pos)
  .map(o=>({o,id:siteKey(o),col:o.pos%scene.value.width+1,row:Math.floor(o.pos/scene.value.width)+1})))
const selectedRecord=ref(g.value.pending==='defeat'?0:-1)
const role=computed(()=>g.value.job!)
const statuses=computed(()=>{
  const state=b.value
  if (!state) return []
  const labels:string[]=[]
  if (state.burn) labels.push('灼烧 ×'+state.burn)
  if (hasRelic(g.value,'fury')) labels.push('赤隼之羽 · '+furyText(bars.hero,stats.value.max))
  if (state.used.tempo) labels.push('双刀攻速 +'+state.used.tempo*2+'%')
  if (state.buff>state.playerRound) labels.push(['疾风步','魔力增幅','晨曦祝福','守城姿态'][role.value])
  if (state.shout>state.enemyRound) labels.push('战吼')
  if (state.iron>state.enemyRound) labels.push('铁壁防御')
  if (state.haste>state.playerRound) labels.push('疾速咏唱')
  if (state.guard) labels.push('绝对防御')
  if (state.used.evadeTokens) labels.push('强化闪避 ×'+state.used.evadeTokens)
  if (state.used.shadow>state.playerRound) labels.push('残影步')
  if (state.used.starwall>state.playerRound) labels.push('星界壁垒')
  if (state.used.taunt>state.enemyRound) labels.push('挑衅')
  if (state.used.vow>state.playerRound) labels.push('骑士誓约')
  if (state.used.penance) labels.push('神圣灼烧 ×'+state.used.penance)
  if (state.shields.some(s=>s.sanctuary)) labels.push('神圣庇护')
  if (state.lastSpell) labels.push('可重施 · '+skills[1][state.lastSpell].name)
  if (state.dawn) labels.push('破晓')
  if (state.used.oath) labels.push('必定格挡 ×'+state.used.oath)
  if (state.used.temper) labels.push('百炼 · 减伤 '+state.used.temper*3+'%')
  if (state.frost>state.enemyRound) labels.push('敌方减速')
  if (state.weaken>state.enemyRound) labels.push('敌方虚弱')
  if (state.fracture>state.enemyRound || state.report.item==='scroll' && state.enemyRound<3) labels.push('敌方破甲')
  if (state.posture>state.enemyRound) labels.push('敌方防守')
  return labels
})
const attrs=(key:string)=>['crit','critDmg','dodge','block','pen'].includes(key)?'%':''
const motion=shallowRef<Beat>()
const slots=computed(()=>g.value.presets[g.value.preset].map((key,index)=>{
  if (!key) return {index}
  const skill=skills[role.value][key]
  const current=motion.value
  return {
    index,key,name:skill.name,rest:cooldown(key),
    lit:playing.value && current?.skill===key,
  }
}))

/** 只读上一行动末的状态。回合数在选招前递增，显示还需略过的完整行动数。 */
function cooldown(key:Skill) {
  const state=b.value!
  if (key==='E' && state.used.barrier) return '已用'
  if (key==='V' && state.used.lastStand) return '已用'
  return Math.max(0,(state.cooldown[key]??0)-state.playerRound-1)
}
const action=computed(()=>{
  const state=b.value!
  if (!g.value.battle && !playing.value) return state.report.outcome
  if (paused.value) return '暂停中'
  return state.report.actions || playing.value ? '第 '+(state.report.actions+Number(playing.value))+' 次行动':'双方就位'
})
const currentRelics=computed(()=>g.value.relics.map(id=>{
  const {icon,name,effect}=relics[id]
  return {icon,name,effect,hits:b.value!.report.triggers[name]??0}
}))
</script>

<template>
  <template v-if="panel==='manual'">
    <p class="subtle">{{ scene.name }} · {{ here.length }} 个在场目标</p>
    <div class="entryGrid">
      <button v-for="{o,id,col,row} in here" :key="o.id" class="entry itemLine" :disabled="!scouted(id)" @click="inspectEnemy(id)">
        <Art :kind="enemyArt(o)"/>
        <div>
          <h3>{{ o.title }}</h3>
          <small>{{ col }} 列 {{ row }} 行　{{ scouted(id)?'查看情报 ›':'未探查' }}</small>
        </div>
      </button>
    </div>
    <div class="centerPiece" v-if="!here.length"><Art kind="book"/><p>这里很安静。</p></div>
  </template>
  <template v-else-if="panel==='enemy'">
    <template v-if="identified">
      <div class="speaker">
        <Art :kind="enemyArt(entry)"/>
        <div>
          <small><i v-if="entry.role" aria-hidden="true" :class="['rankMark',entry.role]"></i>{{ enemyRank(entry) }} · {{ foe.species }}</small>
          <h3>金币 +{{ rewardFor(entry) }}　历练 +{{ experience }}</h3>
          <p v-if="promotion" class="reward">获胜升至 {{ promotion.level }} 级<br>
            <span class="levelPreview">{{ promotion.label }}</span>　<span class="levelPreview">自由属性点 +{{ promotion.points }}</span>
          </p>
          <p v-if="entry.role==='chief'">上楼前需击败本层守将。</p>
          <p v-if="entry.kind==='boss'">界石、职业封缄印与结案回执</p>
          <p v-if="growth" class="reward">{{ growth }}</p>
          <p>{{ foe.traits }}</p>
        </div>
      </div>
      <details v-if="foeMap[enemyId]==='throne'" class="entry watchPanel">
        <summary>{{ throneWatch.name }} · 双攻与防御</summary>
        <table>
          <thead><tr><th>阶段</th><th>物攻</th><th>法攻</th><th>防御</th><th>速度</th></tr></thead>
          <tbody>
            <tr v-for="stage in royalStages" :key="stage.name">
              <th>{{ stage.name }} ×{{ stage.power }}<small>{{ stage.threshold }}</small></th>
              <td>{{ stage.stats.atk }}</td><td>{{ stage.stats.mag }}</td><td>{{ stage.stats.def }}</td><td>{{ stage.stats.speed }}</td>
            </tr>
          </tbody>
        </table>
      </details>
      <AffixList :ids="traits"/>
      <div v-if="inAura(g,entry)" class="warning">军旗 · 双攻和防御提高 10%，已计入面板</div>
      <div class="statGrid enemyStats">
        <div v-for="k in statKeys" :key="k"><small>{{ k==='max'?'生命':statNames[k] }}</small><b>{{ Math.floor(profile[k]) }}{{ attrs(k) }}</b></div>
      </div>
      <p v-for="a in abilities" :key="a" class="subtle">{{ a }}</p>
      <p v-if="foe.hidden" class="prose">{{ known?foe.hidden:'特殊能力 · ？？？' }}</p>
    </template>
    <div v-else class="itemLine"><Art :kind="enemyArt(entry)"/><small>未探查</small></div>
    <template v-if="preparing && at(entry)">
      <div class="entry">
        <b>{{ job.title }}　{{ g.hp }}/{{ stats.max }}</b>
        <details v-if="g.relics.length" class="subtle">
          <summary>遗物 · {{ g.relics.map(id=>relics[id].name).join('、') }}<span v-if="g.storedCharge">　{{ job.resource }} +{{ g.storedCharge }}</span></summary>
          <p v-for="id in g.relics" :key="id"><Art :kind="relics[id].icon"/> <b>{{ relics[id].name }}</b>　{{ relics[id].effect }}
            <b v-if="id==='fury'" class="reward">当前{{ furyText(g.hp,stats.max) }}</b>
          </p>
        </details>
        <div class="pills">
          <button v-for="(name,i) in presetNames" :key="i" :aria-pressed="i===g.preset" @click="g.preset=i;commit()">{{ name }}</button>
        </div>
        <b v-if="g.spellPaths && g.passiveLevel>=2">{{ pathLabels[g.spellPaths[g.preset]] }}</b>
        <p>{{ g.presets[g.preset].slice(0,4).map(k=>k?skills[role][k].name:'·').join(' → ') }}</p>
        <small>条件 · {{ g.presets[g.preset].slice(4).map(k=>k?skills[role][k].name:'空位').join(' → ') }}</small>
        <div class="actions">
          <button v-for="(name,t) in {skills:'技能',gear:'装备',bag:'补给'}" :key="t" class="small btn" @click="open(t,true)">{{ name }}</button>
        </div>
        <label v-if="resources.length" class="itemSelect">战斗道具
          <select v-model="item"><option value="">不使用</option><option v-for="id in resources" :key="id" :value="id">{{ items[id].name }} ×{{ g.bag[id] }}</option></select>
        </label>
        <small v-if="item"><template v-if="identified && item==='tonic' && foeMap[enemyId]==='throne'">开战获得 {{ Math.floor(tonicShield*throneWatch.supportRate) }} 护盾。</template><template v-else>{{ items[item].note }}</template> 战败或僵持时返还。</small>
      </div>
      <div class="actions stickyActions"><button class="btn" @click="close">返回</button><button class="primary" @click="challenge(entry,isOrdinary(entry) && prefs.quick)">开始战斗</button></div>
    </template>
    <div v-else-if="scouting" class="actions stickyActions">
      <button class="btn" @click="close">继续探查</button>
      <button class="primary" @click="toggleScouting();close()">结束探查</button>
    </div>
    <div v-else class="actions"><button class="btn" @click="close">返回</button></div>
  </template>

  <template v-else-if="panel==='battle' && b">
    <DuelMeters :hero="g.name" :job="role" :foe="entry.kind==='boss' && b.phase>0?'莱因哈特':entry.title" :enemy="enemyArt(entry,b.kind)"
      :conceal-foe="!identified" :royal-phase="identified && b.target==='f10.B'?b.phase:undefined"
      :hp="bars.hero" :max="stats.max" :opponent="bars.foe" :foe-max="profile.max"
      :shield="bars.shield" :armor="bars.armor" :charging="b.casting!==null" :incoming="!!b.enemyCast"/>
    <BattleStage v-if="canAnimate" v-show="!paused || !identified || !b.report.affixes.length" ref="stage" :speed="prefs.speed" :paused="paused" :job="role"
      :class="{'ruinedHall':b.kind==='shattered','burningHall':b.kind==='last','royalCast':b.enemyCast==='U'}"
      :defeated="!bars.hero" @windup="motion=$event" @impact="battleImpact">
      <template #hero><Art :kind="'combat'+role"/></template>
      <template #foe="{frame}"><FoeSprite :kind="enemyArt(entry,b.kind)" :frame="frame" :defeated="!bars.foe"/></template>
    </BattleStage>
    <div v-else class="simpleStage">
      <Art :kind="jobIcon(g.job)"/><strong>VS</strong><Art :kind="enemyArt(entry,b.kind)"/>
    </div>
    <div class="actionReadout">
      <b>{{ action }}</b>
      <span v-if="entry.kind==='boss'" class="rank4">{{ phases[b.phase] }}</span>
      <div class="resource" :class="'job'+role">
        <span>{{job.resource}}</span>
        <i :style="{'--parts':job.cap}"><i :style="{width:100*bars.charge/job.cap+'%'}"></i></i>
        <b>{{bars.charge}} / {{job.cap}}</b>
      </div>
    </div>
    <div class="combatSlots">
      <span v-for="s in slots" :key="s.index" class="combatSkill" :class="{lit:s.lit,cond:s.index>3,cooling:!!s.rest}"
        :title="s.key?skillText(g,s.key):undefined">
        <template v-if="s.key">
          <Art :kind="skillIcon(role,s.key)"/><b>{{s.name}}</b>
          <small v-if="s.rest">{{s.rest}}</small>
        </template>
        <span v-else>{{s.index>3?'条件':'主动'}} · 空</span>
      </span>
    </div>
    <div v-if="currentRelics.length || statuses.length" class="conditions">
      <span v-for="r in currentRelics" :key="r.name" class="equippedRelic" :title="r.effect">
        <Art :kind="r.icon"/>{{r.name}}<b v-if="r.hits" :key="r.hits">×{{r.hits}}</b>
      </span>
      <span v-for="text in statuses" :key="text">{{text}}</span>
    </div>
    <div v-if="identified && b.target==='f10.B'" class="watchLine">
      <b>{{ throneWatch.name }} ×{{ throneWatch.power[b.phase] }}</b>
      <span>物攻 {{ profile.atk }}　法攻 {{ profile.mag }}　防御 {{ profile.def }}　速度 {{ profile.speed }}</span>
    </div>
    <AffixList v-if="identified" :ids="b.report.affixes" :compact="!paused" :triggers="b.report.triggers"/>
    <div class="fightLines" :class="{expanded:paused}" aria-live="polite">
      <p v-if="!b.lines.length">{{entry.title}} · {{enemyRank(entry)}}</p>
      <p v-for="(line,i) in b.lines.slice(paused?-6:-2)" :key="i">{{line}}</p>
    </div>
  </template>
  <template v-else-if="panel==='records'">
    <p v-if="!g.records.length" class="subtle">还没有交战记录。</p>
    <button v-for="(r,i) in g.records" :key="i" class="entry report" @click="selectedRecord=selectedRecord===i?-1:i">
      <div class="between">
        <b><i v-if="r.target && sites[r.target]?.role" :class="['rankMark',sites[r.target].role]" :aria-label="enemyRank(sites[r.target])" role="img"></i>{{ r.floor }}F　{{ r.title }}</b>
        <strong :class="{loss:r.outcome==='战败'}">{{ r.outcome }}</strong>
      </div>
      <p>生命 {{ r.start }} → {{ r.end }}　{{ r.actions }} 次行动　金币 +{{ r.gold }}<span v-if="r.experience">　历练 +{{ r.experience }}</span></p>
      <p v-if="r.levelUp" class="reward">{{ r.levelUp }}</p>
      <template v-if="i===selectedRecord">
        <AffixList v-if="scouted(r.target)" :ids="r.affixes"/>
        <p v-if="scouted(r.target) && r.outcome==='战败' && r.enemyMax">战败时敌方生命 {{ r.enemyLeft }} / {{ r.enemyMax }}　已回到战前</p>
        <p>受伤 {{ r.received }}　战中恢复 {{ r.healed }}　护盾吸收 {{ r.shielded }}</p>
        <p v-if="r.afterHeal" class="reward">行军干粮 · 战后恢复 {{ r.afterHeal }}</p>
        <p v-if="r.enemyHealed">敌方恢复 {{ r.enemyHealed }}</p>
        <p v-if="r.supply || r.growth" class="reward">
          <span v-if="r.supply">旧版战后补给 +{{ r.supply }}　</span>{{ r.growth }}
        </p>
        <p v-if="r.recovery">恢复　{{ Object.entries(r.recovery).map(([name,v])=>name+' +'+v).join('、') }}</p>
        <small v-if="r.item">{{ items[r.item].name }} ×1{{ r.refunded?' · 已返还':'' }}</small>
        <div v-for="(v,k) in r.damage" :key="k" class="between"><span>{{ k }}</span><b>{{ v }} 伤害</b></div>
        <p v-if="Object.keys(r.triggers).length">触发　{{ Object.entries(r.triggers).map(([name,c])=>name+' ×'+c).join('、') }}</p>
      </template>
    </button>
  </template>
</template>

<style scoped>
.watchPanel table { width:100%;margin-top:10px;border-collapse:collapse;text-align:right;font-size:13px }
.watchPanel th:first-child { text-align:left }
.watchPanel th,.watchPanel td { padding:5px 1px;border-bottom:1px solid var(--line) }
.watchPanel th small { margin:0;font-size:12px;color:var(--muted);font-weight:400 }
.watchLine { display:flex;align-items:center;flex-wrap:wrap;gap:3px 12px;padding:5px 8px;border-left:2px solid var(--brass);background:#452e296b;font-size:12px }
.watchLine b { color:var(--gold) }
.ruinedHall::before { background:linear-gradient(#350f327d,transparent 65%,#b638116b) }
.burningHall::before { background:radial-gradient(ellipse at 75% 53%,#ff7e1f42,transparent 35%),linear-gradient(#17071eb5,#1a0b226c 68%,#7013229e) }
.burningHall :deep(.place.foe) { isolation:isolate }
.burningHall :deep(.place.foe::after) {
  content:"";position:absolute;inset:-17%;pointer-events:none;z-index:-1;border:1px solid #ffce67;
  border-radius:50%;background:repeating-conic-gradient(#ffd885 0deg 2deg,transparent 2deg 15deg);
  mask-image:radial-gradient(closest-side,transparent 85%,black 86% 94%,transparent 95%,black 99%);
  opacity:.6;animation:royalRing 18s linear infinite
}
.burningHall.royalCast :deep(.place.foe::after) { opacity:1;animation-duration:3s;box-shadow:0 0 18px #ffa123 }
.burningHall.paused :deep(.place.foe::after) { animation-play-state:paused }
@keyframes royalRing { to { rotate:1turn } }
.simpleStage { display:flex;align-items:center;justify-content:space-around;color:var(--clay) }
.simpleStage .art { width:29% }
.actionReadout,.resource,.conditions,.combatSkill,.conditions>span { display:flex;align-items:center }
.actionReadout { color:var(--ink);font-size:14px;gap:12px;line-height:1.4;padding:10px 0 8px }
.resource { margin-left:auto;font-size:13px;gap:7px;color:var(--charge) }
.job0 { --charge:#7beacf }.job1 { --charge:#d39eff }.job2 { --charge:#a9ec7b }.job3 { --charge:#ffd16c }
.resource>i { width:clamp(68px,16vw,156px);height:10px;background:#070f20;position:relative }
.resource i i { display:block;height:100%;background:var(--charge);transition:width .19s;box-shadow:inset 0 -3px #0003 }
.resource>i:after { content:"";position:absolute;inset:0;background:linear-gradient(90deg,#111324 1px,transparent 1px) 0 0 / calc(100% / var(--parts)) 100% }
.combatSlots { display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px }
.combatSkill { position:relative;justify-content:center;gap:4px;min-height:43px;background:#0e192b;border:1px solid #4f6173;border-radius:4px;font-size:12px;line-height:1.3 }
.combatSkill .art { width:30px }
.combatSkill.cond { border-color:#80609d;background:#2a213f }
.combatSkill>span:not(.art) { color:#8a9cb3;font-size:11px }
.combatSkill.cooling :is(.art,b) { opacity:.5;filter:grayscale(.62) }
.combatSkill small { position:absolute;top:-3px;right:1px;background:#16192aeb;color:white;font-weight:800;border-radius:3px;padding:0 3px;font-size:11px }
.combatSkill.lit { box-shadow:inset 0 0 13px #febc3257,0 0 0 1px #ffce70;border-color:#fff0ad;color:var(--deep) }
.conditions { flex-wrap:wrap;gap:4px;margin:7px 0 }
.conditions>span { min-height:24px;background:#243957;color:#b5dcff;padding:1px 6px;gap:4px;border-radius:3px;font-size:12px;font-weight:600 }
.conditions .equippedRelic { color:#ffdd8c;background:#46343f }
.equippedRelic b { animation:shine .65s ease-out }
@keyframes shine { 0%{color:white;text-shadow:0 0 8px gold;scale:1.3} }
.fightLines { min-height:3.9em;font-size:13px;line-height:1.5;color:var(--muted);padding:6px 10px;background:#0d13249c;border-left:2px solid var(--brass) }
.fightLines p:last-child { color:var(--ink) }
.fightLines:not(.expanded) p { white-space:nowrap;overflow:hidden;text-overflow:ellipsis }
@media(max-width:690px) {
  .combatSkill { flex-direction:column;min-height:60px;gap:2px;font-size:11px;padding:4px 1px;text-align:center }
  .combatSlots { gap:3px }
  .combatSkill .art { width:26px }
  .actionReadout { gap:5px;font-size:12px }
  .resource { gap:4px;font-size:11px }
  .fightLines { font-size:12px }
}
@media(max-width:385px) {
  .combatSkill b { font-size:10px }
  .combatSkill>span:not(.art) { font-size:10px }
}
@media (min-width:540px) and (max-height:690px) {
  .combatSkill { min-height:44px;padding-block:2px }
  .combatSkill .art { width:23px }
  .actionReadout { padding:6px 0 }
}
</style>
