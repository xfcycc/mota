import { attributeKeys, earn, give, has, remember, wearSlots, type Allocation, type Job, type Run, type Skill, type Slot, type Stats } from './model'
import { adventureProgress, defaultPreset, defaultSpellPaths, dualPower, guardPower, initialSkills, isActive, jobs, maxPassive, pets, presetNames, skills } from './content/jobs'
import { gear, items, prices, statKeys, statText, stock } from './content/items'
import { hasRelic } from './relics'

export function startingGear(j:Job):Run['equipped'] {
  const equipped:Run['equipped']={ 主手:'starter'+j, 防具:'coat' }
  if (j===0) equipped.第二主手='twin'
  return equipped
}
export function gearStats(g:Run,id:string) {
  const item=gear[id]
  if (g.job!==0 || item.slot!=='主手') return item.stats
  const rate=dualPower(g.passiveLevel).weapon
  const stats:Partial<Stats>={}
  for (const k of statKeys) if (item.stats[k]) stats[k]=Math.floor(item.stats[k]*rate/100)
  return stats
}
export const pointValue:Allocation={max:20,atk:1,mag:1,def:1}

/** 每升一级多一个自由点。余额从等级和已投入的点数推导，和导师的技能点分开。 */
export function attributePoints(g:Run) {
  const spent=attributeKeys.reduce((sum,key)=>sum+g.allocation[key],0)
  return adventureProgress(g.experience).level-1-spent
}

export function breakdown(g: Run) {
  const { base,levelGain } = jobs[g.job ?? 0]
  const { level } = adventureProgress(g.experience)
  const levelBonus: Partial<Stats> = {}
  for (const k of statKeys) if (levelGain[k]) levelBonus[k]=levelGain[k]*(level-1)
  const freeBonus:Partial<Stats>={}
  for (const k of attributeKeys) freeBonus[k]=pointValue[k]*g.allocation[k]
  const equipment: Partial<Stats> = {}, permanent: Partial<Stats> = {}
  function sum(acc: Partial<Stats>, stats: Partial<Stats>) {
    for (const k of statKeys) if (stats[k]) acc[k] = (acc[k] ?? 0) + stats[k]!
  }
  for (const id of Object.values(g.equipped)) if (id) sum(equipment, gearStats(g,id))
  for (const stats of Object.values(g.growth)) sum(permanent, stats)
  sum(permanent, levelBonus)
  sum(permanent, freeBonus)
  const total = { ...base }
  for (const k of statKeys) total[k] += (permanent[k] ?? 0) + (equipment[k] ?? 0)
  if (g.job===0) total.speed=Math.floor(total.speed*(100+dualPower(g.passiveLevel).speed)/100)
  if (g.job===3) {
    const k=guardPower(g.passiveLevel)
    total.max=Math.floor(total.max*(100+k.health)/100)
    total.def=Math.floor(total.def*(100+k.defense)/100)
    total.block+=k.block
  }
  total.block = Math.min(70, total.block)
  total.crit = Math.min(80, total.crit)
  total.dodge = Math.min(45, total.dodge)
  total.pen = Math.min(70, total.pen)
  total.critDmg = Math.min(300, total.critDmg)
  return { base, levelBonus, freeBonus, equipment, permanent, total }
}
export const attributes = (g: Run) => breakdown(g).total

/** 一次战斗可能跨级，按本次获得的历练预览全部职业增量和新增的自由点。 */
export function levelReward(g:Run, earned:number) {
  const experience=g.experience+earned
  const {level}=adventureProgress(experience)
  const levels=level-adventureProgress(g.experience).level
  if (!levels) return
  const gain:Partial<Stats>={}
  const before=attributes(g), after=attributes({...g,experience})
  for (const k of statKeys) if (after[k]!==before[k]) gain[k]=after[k]-before[k]
  return {level,hp:after.max-before.max,label:statText(gain),points:levels}
}

/** 预览阶段不动存档。确认后一次投入所选点数，生命只补实际新增的上限。 */
export function assignAttributes(g:Run, allocation:Allocation) {
  if (g.job===null || g.battle || !g.hp) return
  if (attributeKeys.some(k=>!Number.isSafeInteger(allocation[k]) || allocation[k]<g.allocation[k])) return
  const remaining=attributePoints({...g,allocation})
  if (remaining<0 || remaining===attributePoints(g)) return
  const before=attributes(g)
  g.allocation={...allocation}
  const after=attributes(g)
  g.hp+=after.max-before.max
  return statText(Object.fromEntries(attributeKeys.map(k=>[k,after[k]-before[k]])))
}

/** 新增的永久生命按有效上限差同步加血，装备变更只截断。 */
export function grow(g: Run, origin: string, add: Partial<Stats>) {
  const old = attributes(g).max
  g.growth[origin] = add
  g.hp += attributes(g).max - old
}
export function acquire(g: Run, id: string) {
  remember(g.gear,id)
  g.flags.newGear=true
  return '获得 ' + gear[id].name
}
export function canWear(g:Run,id:string,slot:Slot) {
  const info = gear[id]
  return !!info && g.gear.includes(id) && (info.job===undefined || info.job===g.job)
    && (slot==='第二主手'?g.job===0 && info.slot==='主手':info.slot===slot)
}
/** 试穿与确认用同一套换装逻辑。两手交换时，原武器移到腾出的槽。 */
export function outfit(g:Run,id:string,slot:Slot) {
  const equipped={...g.equipped}
  const old=wearSlots(g.job).find(k=>equipped[k]===id)
  if (old===slot) delete equipped[slot]
  else {
    if (old) {
      if (equipped[slot]) equipped[old]=equipped[slot]
      else delete equipped[old]
    }
    equipped[slot]=id
  }
  return equipped
}
export function equip(g: Run, id: string, slot:Slot) {
  if (!canWear(g,id,slot)) return '这件装备无法使用'
  const off=g.equipped[slot]===id
  g.equipped=outfit(g,id,slot)
  g.hp = Math.min(g.hp, attributes(g).max)
  return (off ? '卸下 ' : '装备 ') + gear[id].name
}
export function learn(g: Run, k: Skill) {
  if (g.job === null || g.learned[k] || !skills[g.job][k]) return ''
  const j = g.job
  g.learned[k] = 1
  g.presets.forEach((row,i) => {
    const index = defaultPreset(j,i).indexOf(k)
    if (index === -1) return
    if (!row[index]) row[index] = k
    else {
      const free = row.findIndex((v,slot) => !v && (slot < 4) === isActive(k))
      if (free !== -1) row[free] = k
    }
  })
  return '习得 ' + skills[j][k].name
}
export function apprentice(g: Run, j: Job, name: string) {
  if (g.job !== null) return
  g.job = j
  g.name = name.trim().slice(0,12) || '旅人'
  g.equipped = startingGear(j)
  g.gear = Object.values(g.equipped)
  g.hp = attributes(g).max
  give(g,'token')
  give(g,'letter')
  g.presets = presetNames.map(() => Array(6).fill(null))
  if (j===1) g.spellPaths=defaultSpellPaths()
  for (const k of initialSkills(j)) learn(g,k)
  g.flags.home = true
}

export function setSkill(g: Run, slot: number, k: Skill | null) {
  const row = g.presets[g.preset]
  if (slot < 0 || slot > 5 || !row || k && (!g.learned[k] || isActive(k) !== (slot < 4))) return
  const old = k ? row.indexOf(k) : -1
  if (old >= 0) row[old] = row[slot]
  row[slot] = k
}
export function train(g: Run, k: Skill) {
  if (!g.points || g.learned[k] !== 1 || g.job === null) return ''
  g.points--
  g.learned[k] = 2
  return skills[g.job][k].name + ' · 精通'
}
/** 生命上限随被动变化时保持血量比例，避免反复洗点补血。 */
function setPassiveLevel(g:Run,level:number) {
  const old=attributes(g).max
  g.passiveLevel=level
  const next=attributes(g).max
  if (g.hp && next!==old) {
    const ratio=g.hp*next/old
    g.hp=next>old?Math.floor(ratio):Math.ceil(ratio)
  }
}
export function trainPassive(g:Run) {
  if (g.job===null || g.battle || !g.points || g.passiveLevel>=maxPassive) return ''
  g.points--
  setPassiveLevel(g,g.passiveLevel+1)
  return jobs[g.job].passive+' · '+g.passiveLevel+' 级'
}
export function resetTraining(g: Run) {
  g.points+=g.passiveLevel-1
  setPassiveLevel(g,1)
  for (const k of Object.keys(g.learned) as Skill[]) {
    if (g.learned[k] === 2) g.points++
    g.learned[k] = 1
  }
  return '已返还技能点，保留三套编排'
}

export function heal(g: Run, points: number) {
  const value = Math.max(0, Math.min(points, attributes(g).max - g.hp))
  g.hp += value
  return value
}
/** 商店、背包和实际使用共用恢复量，地图血瓶与住宿按原规则处理。 */
export function foodHealing(g:Run,id:string) {
  return Math.floor((items[id]?.heal??0)*(hasRelic(g,'remedy') ? 1.25:1))
}
export const foodNote=(g:Run,id:string)=>'战斗外恢复 '+foodHealing(g,id)+' 生命。'
export function useFood(g: Run, id: string) {
  if (!has(g,id) || g.hp <= 0 || g.battle) return ''
  const amount = heal(g,foodHealing(g,id))
  if (!amount) return '生命已满'
  give(g,id,-1)
  return items[id].name + ' · 生命 +' + amount
}
export const innPrice = 200
export function innCost(g: Run) {
  return g.hp > 0 && g.hp < attributes(g).max ? innPrice : 0
}
export function rest(g: Run) {
  const price = innCost(g)
  if (!price) return '无需住宿'
  if (g.gold < price) return '金币不足'
  g.gold -= price
  const restored = heal(g,attributes(g).max)
  return '安睡一晚 · 生命 +' + restored
}
export function companion(g: Run, id: Run['pet']) {
  if (id && !g.pets.includes(id)) return ''
  g.pet = id
  return id ? pets[id].name + ' 加入旅途' : '伙伴在驿站休息'
}

export function offer(g: Run, id: string) {
  const product = stock[id]
  const remaining = product.count - (g.bought[product.stock ?? id] ?? 0)
  const waiting = id === 'yellow' && !g.visited.includes('f5') ? '抵达 5F 后到货'
    : id === 'blue' && !g.flags.power ? '修好货梯后到货' : ''
  const productId = id === 'steel' ? id+g.job : id
  const def = gear[productId] || items[id]
  const note = id === 'steel' ? statText(gear[productId].stats)
    : items[id].heal ? foodNote(g,id) : items[id].note
  return { id, name:def.name, icon:def.icon, note, waiting, price:product.price, remaining, productId }
}
export function buy(g: Run, id: string) {
  const o = offer(g,id)
  if (o.waiting || o.remaining < 1) return '尚未到货或已售罄'
  if (o.price > g.gold) return '金币不足'
  g.gold -= o.price
  const key = stock[id].stock ?? id
  g.bought[key] = (g.bought[key] ?? 0) + 1
  if (id === 'steel') acquire(g,o.productId)
  else give(g,id)
  return '购入 ' + o.name + ' · 金币 −' + o.price
}
export function soldState(g: Run, ids: string[]) {
  const allowed = g.gear.filter(id => ids.includes(id) && gear[id].grade < 4)
  const equipped = { ...g.equipped }
  for (const slot of wearSlots(g.job)) if (allowed.includes(equipped[slot] ?? '')) delete equipped[slot]
  const max = attributes({ ...g, equipped }).max
  const money = allowed.reduce((sum,id) => sum + prices[gear[id].grade],0)
  return { equipped, money, max, hp:Math.min(g.hp,max), allowed }
}
export function sell(g: Run, ids: string[]) {
  const result = soldState(g, ids)
  if (!result.money) return '未选中可出售的装备'
  g.gear = g.gear.filter(id => !result.allowed.includes(id))
  g.equipped = result.equipped
  g.hp = result.hp
  earn(g,result.money)
  return '已出售 ' + result.allowed.length + ' 件 · 金币 +' + result.money
}
