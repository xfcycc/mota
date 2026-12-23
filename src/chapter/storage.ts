import { scenes, siteKey, sites, isEnemy, isOrdinary } from './content/tower'
import { residentSite, tour } from './content/outings'
import { experienceFor, foeMap, foes } from './content/enemies'
import { battleItems, gear, spoils } from './content/items'
import { defaultPreset, defaultSpellPaths, isActive, isSkill, jobs, levelThresholds, maxPassive, skills, spellPaths } from './content/jobs'
import { attributePoints, attributes, canWear } from './inventory'
import { hasRelic, relicIds, relicLimit, relics } from './relics'
import { affixes, type AffixId } from './affixes'
import { restoreChallenge, type BattleRecord } from './combat'
import { knownStory, restoreStory } from './content/dialogue'
import { restoreMaterial } from './content/lessons'
import { adjacent, empty, strolls } from './world'
import { attributeKeys, earn, emptyAllocation, give, has, remember, remove, taken, type Collection, type Preferences, type Run, type Skill, type Slot } from './model'

// 只在独立试玩包提供王座入口，存档与军营试玩、正式冒险各自独立。
export const throneTrial=import.meta.env.MODE==='camp' && new URLSearchParams(location.search).get('throne')==='1'
const prefix=throneTrial?'ember-throne-preview:':import.meta.env.MODE==='camp'?'ember-camp-preview:':'ember-kingdom-v2:'
export type SaveName = 'current'|'floor'|'1'|'2'|'3'
export const slotsList: SaveName[]=['floor','1','2','3']
export interface Snapshot { time:number; run:Run }
export type SlotStatus = Snapshot | 'invalid' | null

/** 仅转换读出的副本。已领的支线奖励对应的新拾取点会消失，已击败但未领赏的敌人补差额。 */
function upgradeLegacy(r:Run & { cleared?:string[]; accepted?:string[]; tracked?:string }) {
  if (!Array.isArray(r.cleared)) return
  const paid = new Set(r.cleared)
  const sitesPaid:Record<string,string> = {
    squad:'f2.L', slime:'f3.L', delivery:'f4.T', breakfast:'f6.B', cat:'f6.J',
  }
  for (const [task,key] of Object.entries(sitesPaid)) {
    if (paid.has(task)) remove(r,sites[key])
  }
  const bounties:Record<string,string> = { 'f4.f':'delivery','f5.A':'arrows','f5.B':'arrows','f7.F':'lift' }
  for (const [key,task] of Object.entries(bounties)) {
    if (taken(r,key) && !paid.has(task)) earn(r,spoils[key])
  }
  if (r.flags.power && !paid.has('lift')) give(r,'yellow')
  if (has(r,'box')) give(r,'tonic')
  if (r.job!==null && !has(r,'writ') && !has(r,'letter')) give(r,'letter')
  for (const id of ['meal','spice','license','box']) delete r.bag[id]
  r.classDone=paid.has('class')
  r.prepared=''
  delete r.accepted
  delete r.cleared
  delete r.tracked
  if (!r.pending && !r.battle) r.lastMessage='已接续冒险 · 旧委托奖励已移到地图与怪物'
}

/** 旧档按已击败的实例换算历练并保留原等级。早期存档会把未部署的援军也记作移除，
 * 此时按原胜场进度折算，避免把没打过的怪算进去。 */
function upgradeExperience(r:Run) {
  if (r.experience!==undefined) return
  const victories=[0,4,11,21,34,50,69,91,116,144]
  const index=victories.filter(n=>r.kills>=n).length-1
  const defeated=Object.values(sites).filter(o=>isEnemy(o) && r.removed[o.id])
  const start=levelThresholds[index]
  if (defeated.length===r.kills) {
    r.experience=Math.max(start,defeated.reduce((sum,o)=>sum+experienceFor(o),0))
  } else if (index+1<victories.length) {
    const ratio=(r.kills-victories[index])/(victories[index+1]-victories[index])
    r.experience=start+Math.floor(ratio*(levelThresholds[index+1]-start))
  } else r.experience=start
  r.allocation=emptyAllocation()
}

/** 老档保留已投入的点、预设和物品。已领的第一段传承折成一点，旧副手改作武器。 */
function upgradeJobs(r:Run & {passive?:boolean}) {
  if (r.passiveLevel!==undefined || typeof r.passive!=='boolean') return
  r.passiveLevel=1
  if (r.passive) {
    r.flags.lesson=true
    r.points++
  }
  delete r.passive
  if (r.job===null) return
  if (r.battle) {
    r.battle.haste=0
    r.battle.shout=0
  }
  const equipment=r.equipped as Run['equipped'] & {副手?:string}
  const old=equipment.副手
  delete equipment.副手
  if (r.job===0) {
    remember(r.gear,'twin')
    equipment.第二主手=old??'twin'
  } else if (old && (!equipment.主手 || gear[equipment.主手].grade<gear[old].grade)) {
    equipment.主手=old
  }
  r.hp=Math.min(r.hp,attributes(r).max)
}

/** 仅替换未调整的旧法师预设。自定义编排与战中指针保留，护盾交给玩家手动装入。 */
function upgradeSpells(r:Run) {
  if (r.battle) r.battle.iron??=0
  if (r.job!==1 || r.spellPaths) return
  r.spellPaths=defaultSpellPaths()
  r.learned.E=1
  const previous=['BCA-XY','ADB-XY','CBADYX']
  r.presets.forEach((row,i)=>{
    if (r.battle && i===r.preset) return
    const old=[...previous[i]].map(k=>r.learned[k as Skill]?k:null)
    if (row.every((k,n)=>k===old[n])) {
      r.presets[i]=defaultPreset(1,i).map(k=>k && r.learned[k]?k:null)
    }
  })
}

/** 旧档只结转各场景已经消耗的瓶数。之后血瓶只用自己的地图编号存取。 */
function upgradeFixedBottles(r:Run & { bottles?:Record<string,number[]>; effects?:Record<string,number> }) {
  if (r.flags.fixedBottles) return
  for (const scene of r.visited) {
    const objects=scenes[scene].sites
    const spent:Record<number,number>={}
    for (const o of objects) {
      if (!isEnemy(o) || !r.removed[o.id]) continue
      const amount=o.kind==='boss'?120:o.role==='chief'||o.kind==='elite'?80:o.role==='sentry'?60:o.light?100:0
      const left=r.bottles?.[scene+'.'+o.code]??[]
      if (amount && !left.includes(amount)) spent[amount]=(spent[amount]??0)+1
    }
    for (const o of objects) {
      if (o.bottleHp && spent[o.bottleHp]>0) {
        remove(r,o)
        spent[o.bottleHp]--
      }
    }
  }
  if (r.effects?.bell || r.bottles?.['f8.H']?.includes(180)) give(r,'exhibit')
  delete r.bottles
  r.flags.fixedBottles=true
}

/** 旧卡的实物、已发现的暗道和剧情保留。旧战斗先打完，缺少的遗物在恢复探索时补选。 */
function upgradeRelics(r:Run & { effects?:unknown; choices?:unknown }) {
  // 仅在首次升级时截取已到访的场景。未来新开的楼层和领取轮次使用扩充后的池。
  if (r.legacyPool===undefined) {
    r.legacyPool=r.relics && r.job!==null ? {
      scenes:[...r.visited], round:r.relics.length<relicLimit(r)?r.relics.length:undefined,
    } : null
  }
  if (r.relics!==undefined) return
  r.relics=[]
  r.storedCharge=0
  if (r.pending==='event') r.pending=''
  if (r.flags.crack) r.flags['f4.w']=true
  delete r.flags.crack
  delete r.effects
  delete r.choices
  if (r.job!==null && !r.pending && !r.battle) r.lastMessage='已接续冒险 · 请选择遗物'
}

/** 旧战报和打到一半的战斗按当时的词条继续；再次开战才给已见敌人补齐整组。 */
function upgradeAffixes(r:Run) {
  if (r.singleAffixScenes!==undefined) return
  r.singleAffixScenes=r.relics?[...r.visited]:[]
  function migrate(record:BattleRecord & {affix?:AffixId}) {
    record.affixes=record.affix?[record.affix]:[]
    delete record.affix
  }
  for (const record of r.records) migrate(record)
  if (r.battle) {
    const {report,used}=r.battle
    migrate(report)
    if (report.affixes.includes('drain')) used.foeDrain=report.enemyHealed??0
  }
}

function validAffixes(record:BattleRecord) {
  const ids=record.affixes
  return Array.isArray(ids) && ids.every(id=>Object.hasOwn(affixes,id)) && new Set(ids).size===ids.length
}

/** 旧版死亡档只有战报能还原战前消耗。迁移只作用于读出的副本，刷新不会重复返还。 */
function upgradeRetries(r:Run & {revives?:number; attempts?:Record<string,number>}) {
  if (r.revives===undefined) return
  delete r.revives
  delete r.attempts
  const report=r.battle?.report??r.records[0]
  const target=report?.target && sites[report.target]
  const before={storedCharge:r.storedCharge,prepared:target && isOrdinary(target)?report.item:r.prepared}
  if (r.battle) {
    r.battle.before=before
    if (target && target.kind==='boss') {
      // 升级前的王铠三阶段共用 2450 生命，保留当前阶段及剩余生命比例。
      r.battle.hp=Math.ceil(r.battle.hp*foes.throne.stats.max/2450)
      report.enemyMax=foes.throne.stats.max
    }
  } else if (r.pending==='death') {
    if (target && report.outcome==='战败' && target.scene===r.scene &&
        adjacent(scenes[r.scene],r.pos,target.pos) && !r.lastMessage.startsWith('地图伤害')) {
      restoreChallenge(r,report,before)
      r.pending='defeat'
      r.lastMessage='已恢复至战前'
    } else {
      // 旧版地图死亡没有记录上一个落点和血量，保留当前位置和探索进度。
      r.hp=1
      r.pending=''
      r.lastMessage='旧档没有上一步记录，已在原地保留 1 点生命'
    }
  }
}

/** 所有读档先检查整份快照，避免用半截数据覆盖正在玩的角色。 */
export function validRun(r:Run) {
  if (!r || r.version!==2 || !scenes[r.scene] || !Number.isInteger(r.pos) || !Number.isInteger(r.seed)) return false
  if (!r.flags || !r.bag || !r.removed || !r.growth || !r.equipped || !r.bought || !r.walked || !r.arrivals || !r.learned || !r.marks) return false
  if (![r.visited,r.records,r.gear,r.presets,r.pets].every(Array.isArray)) return false
  if (!Array.isArray(r.storyLog)) return false
  if (typeof r.classDone!=='boolean' || (r.prepared!=='' && (!battleItems.includes(r.prepared)||!has(r,r.prepared)))) return false
  if (![0,1,2,3,null].includes(r.job) || typeof r.name!=='string') return false
  if (r.pet!==null && !r.pets.includes(r.pet) || !r.pets.every(id=>id==='stone'||id==='lamp')) return false
  if (!r.allocation || ![r.gold,r.hp,r.points,r.steps,r.kills,r.experience,r.income,...attributeKeys.map(k=>r.allocation[k]),...Object.values(r.bag)].every(n=>Number.isSafeInteger(n)&&n>=0)) return false
  if (attributePoints(r)<0) return false
  if (!r.visited.includes(r.scene) || !r.visited.every(k=>scenes[k] && Array.isArray(r.walked[k]))) return false
  if (r.strolling!==undefined && (!Object.hasOwn(strolls,r.strolling) || residentSite(r,r.strolling).scene!==r.scene)) return false
  if (!empty(r,scenes[r.scene],r.pos) || !r.walked[r.scene].includes(r.pos)) return false
  if (!Object.entries(r.arrivals).every(([k,p])=>sites[k]?.target && r.walked[sites[k].scene]?.includes(p))) return false
  if (![0,1,2,3,null].includes(r.preference)) return false
  if (r.job===null && (scenes[r.scene].floor!==1 || r.hp!==0 || r.preference===null && r.scene!=='hall')) return false
  if (r.job!==null && !r.hp) return false
  if (r.pending==='defeat') {
    const last=r.records[0], target=last?.target && sites[last.target]
    if (!target || last.outcome!=='战败' || target.scene!==r.scene || r.removed[target.id] ||
        !adjacent(scenes[r.scene],r.pos,target.pos) || r.hp!==last.start) return false
  }
  if (r.job!==null && (r.presets.length!==3 || !r.presets[r.preset])) return false
  if (r.job===1 && (r.spellPaths?.length!==3 || !r.spellPaths.every(path=>spellPaths.includes(path)))) return false
  if (r.job!==null && Object.keys(r.learned).some(k=>!isSkill(k) || !skills[r.job!][k])) return false
  if (r.battle?.casting===-1 && r.battle.lastSpell!=='B') return false
  if (!r.presets.every(row=>Array.isArray(row) && row.length===6 &&
      row.every((k,i)=>k===null || isSkill(k) && r.learned[k] && isActive(k)===(i<4)))) return false
  if (!Number.isInteger(r.passiveLevel) || r.passiveLevel<1 || r.passiveLevel>maxPassive) return false
  if (!r.gear.every(k=>!!gear[k]) || !Object.entries(r.equipped).every(([slot,id])=>canWear(r,id,slot as Slot))
    || new Set(Object.values(r.equipped)).size!==Object.keys(r.equipped).length) return false
  if (!Array.isArray(r.relics) || r.relics.length>relicLimit(r) || new Set(r.relics).size!==r.relics.length ||
      !r.relics.every(id=>relicIds.includes(id) && (relics[id].job===undefined || relics[id].job===r.job))) return false
  if (r.legacyPool && !Array.isArray(r.legacyPool.scenes)) return false
  if (!Array.isArray(r.singleAffixScenes) || !r.records.every(validAffixes)) return false
  const chargeLimit=r.job!==null && hasRelic(r,'ember') ? jobs[r.job].cap : 0
  const validCharge=(value:number)=>Number.isInteger(value) && value>=0 && value<=chargeLimit
  if (!validCharge(r.storedCharge)) return false
  const b=r.battle
  if (b && (!foeMap[b.target] || !foes[b.kind] || sites[b.target].scene!==r.scene ||
    !b.before || !validCharge(b.before.storedCharge) ||
    !b.report || !validAffixes(b.report) || !Number.isFinite(b.hp) || b.hp<=0 || !Number.isFinite(b.playerTime+b.enemyTime) ||
    !Number.isSafeInteger(b.report.start) || b.report.start<=0 || (b.report.item!=='' && !battleItems.includes(b.report.item)) ||
    (b.before.prepared!=='' && (!battleItems.includes(b.before.prepared) || b.before.prepared!==b.report.item && !has(r,b.before.prepared))) ||
    !b.report.damage || !b.report.triggers || !Array.isArray(b.lines) || r.pending ||
    b.random.length!==6 || !b.cooldown || !b.used || !Array.isArray(b.shields))) return false
  return true
}
export function readSlot(id:SaveName):SlotStatus {
  try {
    const raw=localStorage.getItem(prefix+id)
    if (!raw) return null
    const v:Snapshot=JSON.parse(raw)
    upgradeExperience(v.run)
    upgradeLegacy(v.run)
    upgradeJobs(v.run)
    upgradeSpells(v.run)
    restoreMaterial(v.run)
    if (v.run.storyLog===undefined) restoreStory(v.run)
    else {
      // 已读记录跟随新入口，避免旧档再次触发同一段对白。
      const moved:Record<string,string>={hall:'f1.a',f1:'f1.b','f5.?':'f5.p','f8.?':'f8.C'}
      v.run.storyLog=v.run.storyLog.map(key=>moved[key]??key).filter(knownStory)
    }
    // 不往旧档已经走过的楼层塞怪，避免封住角色、飞行落点或原有的回程路线。
    if (!v.run.flags.ranks) {
      for (const key of v.run.visited) {
        for (const o of scenes[key].sites) if (o.reinforcement) remove(v.run,o)
      }
      v.run.flags.ranks=true
    }
    upgradeFixedBottles(v.run)
    upgradeAffixes(v.run)
    upgradeRelics(v.run)
    upgradeRetries(v.run)
    // 老档的公会导师已外出。若玩家正站在新落点，让导师先站到散步格。
    const r=v.run
    if (r.preference===undefined) {
      r.preference=null
      if (r.strolling && residentSite(r,r.strolling).scene!==r.scene) delete r.strolling
      const here=tour(r).find(({site})=>site.scene===r.scene && site.pos===r.pos)
      if (here) r.strolling=siteKey(here.site)
    }
    return Number.isFinite(v.time) && validRun(v.run) ? v : 'invalid'
  } catch { return 'invalid' }
}
export function storeValue(id:SaveName|'book'|'prefs', data:unknown) {
  try {
    localStorage.setItem(prefix+id,JSON.stringify(data))
    return true
  } catch { return false }
}
export function saveRun(id:SaveName,run:Run) {
  return storeValue(id,{time:Date.now(),run})
}
function restore<T extends object>(id:string, fallback:T):T {
  try {
    const v=JSON.parse(localStorage.getItem(prefix+id)??'null')
    return { ...fallback, ...v }
  } catch { return fallback }
}
export function readPreferences(music=true):Preferences {
  const p=restore('prefs',{ quick:false,danger:false,speed:1,labels:true,music,musicVolume:20,voice:music,voiceVolume:90 })
  if (![1,2,4].includes(p.speed)) p.speed=1
  if (!Number.isFinite(p.musicVolume) || p.musicVolume<0 || p.musicVolume>100) p.musicVolume=20
  if (!Number.isFinite(p.voiceVolume) || p.voiceVolume<0 || p.voiceVolume>100) p.voiceVolume=90
  return p
}
export function readBook():Collection {
  const book=restore<Collection & {cards?:string[]}>('book',{relics:[],enemies:[],secrets:[],gear:[],people:[],stories:[]})
  delete book.cards
  for (const k of Object.keys(book) as (keyof Collection)[]) if (!Array.isArray(book[k])) book[k]=[]
  book.relics=book.relics.filter(k=>relicIds.includes(k))
  book.enemies=book.enemies.filter(k=>foeMap[k])
  book.gear=book.gear.filter(k=>gear[k])
  book.people=book.people.filter(k=>sites[k]?.kind==='npc')
  return book
}
export function updateBook(book:Collection,g:Run) {
  const before=JSON.stringify(book)
  for (const o of scenes[g.scene].sites) if (isEnemy(o)) remember(book.enemies,o.scene+'.'+o.code)
  for (const id of g.gear) remember(book.gear,id)
  for (const k of Object.keys(g.flags)) if (k.startsWith('secret:')) remember(book.secrets,k.slice(7))
  for (const id of g.relics) remember(book.relics,id)
  for (const k of g.pets) remember(book.stories,k==='stone'?'小石甲':'豆灯')
  if (g.flags['f1.C']) remember(book.stories,'第十一号接引令')
  if (g.flags.power) remember(book.stories,'第七号货梯通车')
  if (g.victory) remember(book.stories,'余烬之王')
  if (before!==JSON.stringify(book)) storeValue('book',book)
}
