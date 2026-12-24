<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSession } from './session'
import { furyText, relics } from './relics'
import { attributes, breakdown, equip, foodHealing, gearStats, outfit, setSkill, train, trainPassive, useFood } from './inventory'
import { gear, items, statText, statKeys, statNames, grades, battleItems } from './content/items'
import { jobs, skills, isActive, maxPassive, passiveText, pathLabels, presetNames, skillKeys, spellPaths, skillCooldown, skillText } from './content/jobs'
import { courses, lessonSource } from './content/lessons'
import { isEnemy, sites } from './content/tower'
import { heroineName, signatureLimit, signName, wearSlots, type Slot, type Skill, type SpellPath, type Stats } from './model'
import { jobIcon, heroResource, skillIcon } from './icons'
import Art from './Art.vue'
import AttributeAllocation from './AttributeAllocation.vue'
const { run:g, panel, job, stats, progress, freePoints, levelPreview, open, commit, ask, refundablePoints, respec }=useSession()
const mode=ref('全部')
const signature=ref<string>()
function saveSignature() {
  if (signature.value===undefined) return
  signName(g.value,signature.value)
  signature.value=undefined
  commit('侦探署名已更新','book')
}
const actSlot=ref<number>()
const showStat=ref<keyof Stats>('max')
const breakdowns=computed(()=>breakdown(g.value))
const totalEnemies=computed(()=>g.value.kills+Object.values(sites).filter(o=>isEnemy(o)&&!g.value.removed[o.id]).length)
const learned=computed(()=>skillKeys.filter(k=>g.value.learned[k]))
const row=computed(()=>g.value.presets[g.value.preset])
const skillList=computed(()=>skills[g.value.job!])
const slots=computed(()=>wearSlots(g.value.job))
const sorted=computed(()=>g.value.gear.filter(id=>mode.value==='全部'||gear[id].slot===(mode.value==='第二主手'?'主手':mode.value)).sort((a,b)=>gear[b].grade-gear[a].grade))
const path=computed(()=>g.value.spellPaths?.[g.value.preset])
const passive=computed(()=>passiveText(g.value.job!,g.value.passiveLevel,path.value))
const nextPassive=computed(()=>g.value.passiveLevel<maxPassive?passiveText(g.value.job!,g.value.passiveLevel+1,path.value):'')
function choosePath(value:SpellPath) {
  const r=g.value
  if (!r.spellPaths || r.battle) return
  r.spellPaths[r.preset]=value
  commit(presetNames[r.preset]+' · '+pathLabels[value],'book')
}
const itemKinds=computed(()=>Object.entries(g.value.bag).filter(([,n])=>n>0).map(([id,n])=>{
  if (items[id]) return {id,n,item:items[id]}
  const material=courses[g.value.job!].find(entry=>entry.id===id)!
  const note=lessonSource(g.value,material)+' · 交给 '+job.value.mentor+'，'+material.reward+'。'
  return {id,n,item:{...material,note}}
}))
const format=(k:keyof Stats,value:number)=>value+(['critDmg','crit','pen','block','dodge'].includes(k)?'%':'')
const tier=(k:Skill)=>g.value.learned[k]===2?'精通':'入门'
const cooldown=(k:Skill,mastered=g.value.learned[k]===2)=>k==='E'||g.value.job===3 && k==='V'?'每场一次':'冷却 '+skillCooldown(g.value.job!,k,mastered,g.value.passiveLevel)+' 次行动'
function destinations(id:string):Slot[] {
  if (g.value.job===0 && gear[id].slot==='主手') {
    if (mode.value==='全部') return ['主手','第二主手']
    return [mode.value==='第二主手'?'第二主手':'主手']
  }
  return [gear[id].slot]
}
function gearPreview(id:string,slot:Slot) {
  const s=g.value
  return attributes({...s,equipped:outfit(s,id,slot)})
}
function compare(id:string,slot:Slot) {
  const next=gearPreview(id,slot)
  return statKeys.map(k=>{
    const v=next[k]-stats.value[k]
    return v?statNames[k]+(v>0?' +':' ')+format(k,v):''
  }).filter(Boolean).join('　') || '基础属性不变'
}
function change(id:string,slot:Slot) {
  const next=gearPreview(id,slot)
  const apply=()=>commit(equip(g.value,id,slot),'gear')
  if (g.value.hp>next.max)
    ask('切换装备','生命将截到 '+next.max+'。换回装备不会补回损失的生命。','确认',apply)
  else apply()
}
function equippedAt(slot:Slot) {return gear[g.value.equipped[slot]??'']}
function changeSkill(k:Skill|null) {
  if (actSlot.value===undefined) return
  setSkill(g.value,actSlot.value,k)
  actSlot.value=undefined
  commit('已更新技能预设')
}
function tapSlot(i:number) {
  if (actSlot.value===i) { actSlot.value=undefined;return }
  if (actSlot.value!==undefined && (i<4)===(actSlot.value<4)) {
    const k=row.value[actSlot.value]
    row.value[actSlot.value]=row.value[i]
    row.value[i]=k
    actSlot.value=undefined
    commit('已交换位置')
  } else actSlot.value=i
}
function prepare(id:string) {
  const r=g.value
  if (!battleItems.includes(id) || !r.bag[id]) return
  r.prepared=r.prepared===id?'':id
  commit(r.prepared?'下次普通战使用 '+items[id].name:'已取消预选','gear')
}
function upgrade(k:Skill) {
  const skill=skillList.value[k]
  ask('精通 · '+skill.name,skillText(g.value,k,true)+' '+cooldown(k,true),'精通 · 1 点',()=>commit(train(g.value,k),'book'))
}
function upgradePassive() {
  ask(job.value.passive+' · '+(g.value.passiveLevel+1)+' 级',nextPassive.value,'升级 · 1 点',()=>commit(trainPassive(g.value),'book'))
}
</script>
<template>
  <template v-if="panel==='character'">
    <div class="speaker">
      <Art :kind="jobIcon(g.job)"/>
      <div><small>麦灯巷私家侦探{{ g.victory?' · 杀死勇者的人':'' }}</small>
        <h2>{{ g.name }} · {{ job.title }} {{ progress.level }} 级
          <button v-if="signature===undefined" class="textButton" @click="signature=g.name">改名</button>
        </h2>
        <p>生命 {{ g.hp }} / {{ stats.max }}　金币 {{ g.gold }}</p>
        <p v-if="levelPreview" class="reward">还差 {{ progress.remaining }} 点历练升级<br>
          <span class="levelPreview">{{ levelPreview.label }}</span>　<span class="levelPreview">自由属性点 +{{ levelPreview.points }}</span>
        </p>
        <p v-else class="reward">本章满级</p>
      </div>
    </div>
    <form v-if="signature!==undefined" class="entry" @submit.prevent="saveSignature">
      <label class="nameField">侦探署名<input v-model="signature" :maxlength="signatureLimit" :placeholder="heroineName" autocomplete="off" @focus="($event.target as HTMLInputElement).select()"/></label>
      <div class="actions">
        <button type="button" class="textButton" @click="signature=heroineName">用默认名「{{ heroineName }}」</button>
        <button type="button" class="btn" @click="signature=undefined">取消</button>
        <button class="primary" type="submit" :disabled="!signature.trim() || signature.trim()===g.name">保存</button>
      </div>
    </form>
    <AttributeAllocation v-if="freePoints"/>
    <div class="statGrid">
      <button v-for="key in statKeys" :key="key" @click="showStat=key" :aria-pressed="showStat===key">
        <small>{{ statNames[key] }}</small><b>{{ format(key,stats[key]) }}</b>
      </button>
    </div>
    <section class="entry sourceBlock">
      <b>{{ statNames[showStat] }}来源</b>
      <p>职业基础 {{ format(showStat,breakdowns.base[showStat]) }}</p>
      <p v-if="breakdowns.levelBonus[showStat]">职业成长 +{{ breakdowns.levelBonus[showStat] }}</p>
      <p v-if="breakdowns.freeBonus[showStat]">自由加点 +{{ breakdowns.freeBonus[showStat] }}</p>
      <p v-for="(source,k) in g.growth" :key="k"><template v-if="source[showStat]">{{ k }} +{{ source[showStat] }}</template></p>
      <p v-for="id in g.equipped" :key="id"><template v-if="id && gearStats(g,id)[showStat]">{{ gear[id].name }} +{{ format(showStat,gearStats(g,id)[showStat]!) }}</template></p>
      <p v-if="g.job===3 && ['max','def','block'].includes(showStat) || g.job===0 && showStat==='speed'">{{ job.passive }} · {{ passive }}</p>
    </section>
    <div class="actions">
      <button class="btn" @click="open('gear',true)">更换装备</button>
      <button class="btn" @click="open('skills',true)">技能编排</button>
    </div>
    <h3 class="subhead">本局遗物 · {{ g.relics.length }}</h3>
    <div v-for="(id,index) in g.relics" :key="id" class="entry itemLine">
      <Art :kind="relics[id].icon"/>
      <div><small>{{ index===0?'拜师礼':index*10+'F' }} · {{ relics[id].grade }} · {{ relics[id].style }}</small>
        <h3>{{ relics[id].name }}</h3><p>{{ relics[id].effect }}</p>
        <b v-if="id==='ember'" class="reward">下场带入 {{ g.storedCharge }} {{ job.resource }}</b>
        <b v-if="id==='fury'" class="reward">当前{{ furyText(g.hp,stats.max) }}</b>
      </div>
    </div>
    <div class="rewardLine">步数 {{ g.steps }}　击败 {{ g.kills }} / {{ totalEnemies }}　累计历练 {{ g.experience }}　累计取得 {{ g.income }} 金币</div>
  </template>

  <template v-if="panel==='gear'">
    <div class="equipRow" :class="{single:g.job!==0}">
      <button v-for="s in slots" :key="s" :aria-pressed="mode===s" @click="mode=mode===s?'全部':s">
        <Art v-if="equippedAt(s)" :kind="equippedAt(s).icon"/><span v-else>＋</span>
        <small>{{ s }}</small><b>{{ equippedAt(s)?.name||'空位' }}</b>
      </button>
    </div>
    <div class="between"><h3>{{ mode==='全部'?'所有装备':mode }}</h3>
      <select v-model="mode" aria-label="筛选部位"><option v-for="s in ['全部',...slots]" :key="s">{{ s }}</option></select>
    </div>
    <div class="entryGrid">
      <div v-for="id in sorted" :key="id" class="entry gearEntry">
        <div class="itemLine">
          <Art :kind="gear[id].icon"/><div><small>{{ grades[gear[id].grade] }} · {{ gear[id].slot }} {{ gear[id].job!==undefined?' · '+jobs[gear[id].job!].title:'' }}</small>
          <h3 :class="'rank'+gear[id].grade">{{ gear[id].name }}</h3></div>
        </div>
        <b>{{ statText(gearStats(g,id)) }}</b>
        <small v-if="g.job===0 && gear[id].slot==='主手'">（原值 {{ statText(gear[id].stats) }}）</small>
        <p v-if="gear[id].effect">{{ gear[id].effect }}</p>
        <div class="between wearChoice" v-for="slot in destinations(id)" :key="slot">
          <small>{{ compare(id,slot) }}</small>
          <button :class="g.equipped[slot]===id?'btn small':'primary small'" @click="change(id,slot)">{{ g.equipped[slot]===id?'卸下':'装备' }}{{ g.job===0 && gear[id].slot==='主手'?slot:'' }}</button>
        </div>
      </div>
    </div>
    <p v-if="!sorted.length" class="subtle">还没有这个部位的装备。</p>
  </template>
  <template v-if="panel==='bag'">
    <div class="between"><b class="withIcon"><Art kind="coin"/>{{ g.gold }} 金币</b>
      <button class="btn small" @click="open('gear',true)">装备 ×{{ g.gear.length }}</button></div>
    <div class="entryGrid">
      <div v-for="{id,n,item} in itemKinds" :key="id" class="entry">
        <div class="itemLine">
          <Art :kind="item.icon"/>
          <div><h3>{{ item.name }} ×{{ n }}</h3>
          <small v-if="items[id]?.heal">使用后最多恢复 {{ foodHealing(g,id) }} 点生命</small>
          <small v-else>{{ battleItems.includes(id)?'战前选用 · ':'' }}{{ item.note }}</small></div>
        </div>
        <button v-if="items[id]?.heal" class="primary small" :disabled="g.hp===stats.max" @click="commit(useFood(g,id),'drink')">
          {{ g.hp===stats.max?'生命已满':'使用 · +'+Math.min(foodHealing(g,id),stats.max-g.hp) }}
        </button>
        <button v-else-if="battleItems.includes(id)" class="btn small" @click="prepare(id)">
          {{ g.prepared===id?'取消预选':'下次普通战使用' }}
        </button>
      </div>
    </div>
    <p v-if="!itemKinds.length" class="subtle">背包还是空的。</p>
  </template>
  <template v-if="panel==='skills'">
    <div class="between skillToolbar">
      <div class="pills">
        <button v-for="(n,i) in presetNames" :key="i" :aria-pressed="g.preset===i"
          @click="g.preset=i;actSlot=undefined;commit('切换预设 · '+n)">{{ n }}</button>
      </div>
      <div class="withIcon skillPoints">
        <b>技能点 {{ g.points }}</b>
        <small v-if="refundablePoints">可返还 {{ refundablePoints }} 点</small>
        <button class="small btn" :disabled="!refundablePoints" @click="respec">免费洗点</button>
      </div>
    </div>
    <section class="entry coreSkill">
      <div class="between">
        <h3 class="withIcon"><Art :kind="heroResource[g.job!]"/>{{ job.passive }} · {{ g.passiveLevel }}/{{ maxPassive }}</h3>
        <button v-if="nextPassive" class="primary small" :disabled="!g.points" @click="upgradePassive">升级 · 1 点</button>
        <b v-else class="reward">已满级</b>
      </div>
      <p>{{ job.trait }}</p>
      <div class="pills" v-if="g.job===1 && g.passiveLevel>=2">
        <button v-for="p in spellPaths" :key="p" :aria-pressed="p===path" @click="choosePath(p)">{{ pathLabels[p] }}</button>
      </div>
      <p><b>{{ passive }}</b></p>
    </section>
    <div class="skillSlots">
      <button v-for="(k,i) in row" :key="i" :class="{cond:i>3}" :aria-pressed="actSlot===i" @click="tapSlot(i)">
        <small>{{ i<4?'主动 '+(i+1):'条件 '+(i-3) }}</small>
        <Art v-if="k" :kind="skillIcon(g.job!,k)"/>
        <b>{{ k?skillList[k].name:'＋' }}</b>
      </button>
    </div>
    <div v-if="actSlot!==undefined" class="between selection">
      <b>选择{{ actSlot<4?'主动':'条件' }}技能</b>
      <button class="small btn" @click="changeSkill(null)">留空</button>
    </div>
    <div class="entryGrid">
      <template v-for="k in learned" :key="k">
        <div v-if="actSlot===undefined || isActive(k)===(actSlot<4)" class="entry">
          <div class="between"><h3 class="withIcon"><Art :kind="skillIcon(g.job!,k)"/>{{ skillList[k].name }}</h3><small>{{ isActive(k)?'主动':'条件' }} · {{ tier(k) }} · {{ cooldown(k) }}</small></div>
          <small v-if="row.includes(k)" class="reward">已装备 · 第 {{ row.indexOf(k)+(isActive(k)?1:-3) }} 格</small>
          <p>{{ skillText(g,k) }}</p>
          <div class="actions">
            <button v-if="g.learned[k]===1" class="small btn" :disabled="!g.points" @click="upgrade(k)">精通 · 1 点</button>
            <button v-if="actSlot!==undefined" class="small primary" @click="changeSkill(k)">装入</button>
          </div>
        </div>
      </template>
    </div>
  </template>
</template>
