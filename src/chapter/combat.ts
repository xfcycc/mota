import { earn, has, owns, give, remove, sample, type Run, type Skill, type Stats } from './model'
import { isOrdinary, siteKey, sites, scenes, type Site } from './content/tower'
import { furyBonus, hasRelic, relics, type RelicId } from './relics'
import { affixesOf, affixes, blightReduction, type AffixId } from './affixes'
import { experienceFor, foeOf, foes, foeMap, attackName, phases, throneForms, throneThresholds, throneWatch, type FoeId } from './content/enemies'
import { battleItems, gear, spoils, tonicShield } from './content/items'
import { inAura } from './world'
import { acquire, attributes, grow, heal, levelReward } from './inventory'
import { gracePower, guardPower, isActive, jobs, judgmentDefense, maxPassive, skillCooldown, skills, starPower } from './content/jobs'
import { heroCue, foeCue } from '../battle/cues'
import type { Beat } from '../battle/motion'

export interface BattleRecord {
  target?: string
  affixes: AffixId[]
  supply?: number // 旧战报中已直接恢复的生命
  afterHeal?: number
  enemyHealed?: number
  growth?: string
  experience?: number
  levelUp?: string
  title: string
  floor: number
  outcome: '胜利'|'战败'|'僵持'
  start: number
  end: number
  enemyLeft?: number
  enemyMax?: number
  refunded?: boolean
  actions: number
  received: number
  shielded: number
  healed: number
  recovery?: Record<string,number>
  damage: Record<string,number>
  triggers: Record<string,number>
  gold: number
  quick: boolean
  item: string
}

export interface Battle {
  target: string
  // 生命和扣掉的一件道具已记录在战报，补记其余两项开战时会改变的状态。
  before: { storedCharge:number; prepared:string }
  kind: FoeId
  hp: number
  armor: number
  phase: number
  playerTime: number
  enemyTime: number
  playerRound: number
  enemyRound: number
  nextActive: number
  nextEnemy: number
  /** 居合或陨石的主动槽。双重施法来自条件位，槽号为 -1。 */
  casting: number | null
  enemyCast: string
  cooldown: Partial<Record<Skill,number>>
  charge: number
  haste: number
  shout: number
  burn: number
  buff: number
  frost: number
  weaken: number
  fracture: number
  posture: number
  guard: boolean
  lastSpell?: 'A'|'B'
  iron: number
  dawn: boolean
  shields: { amount:number; sanctuary?:boolean }[]
  used: Record<string,number>
  random: number[]
  side: 'hero'|'foe'
  last: string
  lines: string[]
  report: BattleRecord
}
export function shieldTotal(b:Battle) {
  return b.shields.reduce((v,s)=>v+s.amount,0)
}
/** 按敌人实例判断守望，覆盖开场盾和所有阶段。敌方护盾与恢复走各自的结算。 */
function playerSupport(b:Battle,amount:number) {
  return Math.floor(foeMap[b.target]==='throne' ? amount*throneWatch.supportRate : amount)
}
function addShield(b:Battle, stats:Stats, amount:number) {
  const value=Math.max(0,Math.min(Math.floor(stats.max*.5)-shieldTotal(b),playerSupport(b,amount)))
  if (value) b.shields.push({ amount:value })
  return value
}
export function enemyStats(g:Run, o:Site, id=foeMap[siteKey(o)]) {
  const result={...(id===foeMap[siteKey(o)] ? foeOf(o) : foes[id]).stats}
  const aura=inAura(g,o)
  if (aura) {
    result.atk*=1.1
    result.mag*=1.1
    result.def*=1.1
  }
  return result
}
export function rewardFor(o:Site) {
  return foeOf(o).gold + (spoils[siteKey(o)] ?? 0)
}
export function growthReward(o:Site) {
  if (o.role==='chief') return {gain:{def:2}, label:'防御 +2'}
  if (o.role==='sentry') return {gain:{atk:2,mag:2}, label:'双攻 +2'}
}
function attackRate(g:Run,max:number) {
  return hasRelic(g,'fury') ? 1+furyBonus(g.hp,max) : 1
}
/** 开场等待和之后的正常行动共用计数，额外行动不占减速次数。 */
function slowFactor(b:Battle) {
  const id=b.report.affixes.find(k=>k==='winter'||k==='mire')
  if (!id || b.playerRound>=(id==='winter'?4:2)) return 1
  count(b.report.triggers,affixes[id].name)
  return id==='winter'?1.35:1.2
}
export function beginBattle(g:Run, target:Site, item='', quick=false) {
  if (g.battle || g.job===null || g.hp<=0 || g.removed[target.id] || !foeOf(target)) return
  if (item && (!battleItems.includes(item)||!has(g,item))) return
  const key=siteKey(target), kind=foeMap[key], p=attributes(g)
  const enemy=enemyStats(g,target)
  const traits=affixesOf(g,target)
  const b:Battle={
    before:{storedCharge:g.storedCharge,prepared:g.prepared},
    target:key, kind, hp:enemy.max, armor:0, phase:0,
    // 首格护盾抢先占用第一次施法，实际盾量、魔力和演出仍由本招结算。
    playerTime:g.job===1 && g.presets[g.preset][0]==='E' ? 0
      :100/p.speed/attackRate(g,p.max)*(owns(g,'hush')||owns(g,'tracks') ? .85 : 1)*(hasRelic(g,'boots') ? .8:1),
    enemyTime:100/enemy.speed, playerRound:0, enemyRound:0, nextActive:0, nextEnemy:0,
    casting:null,enemyCast:'',cooldown:{},charge:g.storedCharge,haste:0,shout:0,burn:0,buff:0,frost:0,weaken:0,fracture:0,
    posture:0,guard:false,iron:0,dawn:false,shields:[],used:{},
    // 新挑战重新取样，战中续玩沿用已保存的六条序列。
    random:Array.from(crypto.getRandomValues(new Uint32Array(6))),
    side:'hero',last:'双方就位',lines:[],
    report:{ target:key,affixes:traits,title:target.title,floor:scenes[g.scene].floor,outcome:'胜利',start:g.hp,end:0,enemyMax:enemy.max,
      actions:0,received:0,shielded:0,healed:0,damage:{},triggers:{},gold:0,quick,item },
  }
  if (item) give(g,item,-1)
  if (isOrdinary(target) || (g.prepared && !has(g,g.prepared))) g.prepared=''
  if (b.playerTime>0) b.playerTime*=slowFactor(b)
  for (const id of traits) {
    if (id==='haste') b.enemyTime*=.35
    else if (id==='rampart' || id==='reforged') b.armor=Math.floor(enemy.max*(id==='rampart' ? .14:.12))
    else continue
    count(b.report.triggers,affixes[id].name)
  }
  if (b.charge) count(b.report.triggers,relics.ember.name)
  g.storedCharge=0
  if (hasRelic(g,'boots')) count(b.report.triggers,relics.boots.name)
  const opening=g.job===1?'spark':g.job===3?'pennant':null
  if (opening && hasRelic(g,opening) && b.charge<jobs[g.job].cap) {
    b.charge=Math.min(jobs[g.job].cap,b.charge+(opening==='spark'?1:2))
    count(b.report.triggers,relics[opening].name)
  }
  if (hasRelic(g,'thorns') && addShield(b,p,p.max*.08)) count(b.report.triggers,relics.thorns.name)
  if (hasRelic(g,'keyring') && addShield(b,p,p.max*.08*Math.min(4,g.bag.yellow??0))) count(b.report.triggers,relics.keyring.name)
  if (item==='tonic') addShield(b,p,tonicShield)
  g.battle=b
}

type Attack = 'direct'|'extra'|'counter'|'wolf'
const fired = (b:Battle, key:string) => (b.used[key]??0)>0
function count(tally:Record<string,number>, k:string, n=1) {
  tally[k]=(tally[k]??0)+n
}

/** 一次结清一个正常行动。可选的 beats 按结算顺序收集演出，不写入战报和存档。 */
export function advanceBattle(g:Run, beats?:Beat[]) {
  const b=g.battle!
  const job=g.job!, p=attributes(g), foe=sites[b.target], e=enemyStats(g,foe,b.kind)
  const pressure=foe.kind==='boss'||foe.role==='sentry'||foe.role==='chief'
  const hasTrait=(id:AffixId)=>b.report.affixes.includes(id)
  const relic=(id:RelicId)=>hasRelic(g,id)
  const level=g.passiveLevel, grace=gracePower(level), star=starPower(level,g.spellPaths?.[g.preset])
  const potency=1+star.effect/100
  const blessing=1+grace.strength/100
  const alive=()=>g.hp>0 && b.hp>0
  const mastery=(key:Skill)=>g.learned[key]===2
  const chance=(points:number,lane:number)=>points>=100 || points>0 && sample(b.random,lane)*100<points
  const trigger=(name:string)=>count(b.report.triggers,name)
  const once=(key:string)=>{
    if (fired(b,key)) return false
    b.used[key]=1
    return true
  }
  const heroTurn=b.playerTime<=b.enemyTime+1e-9
  const time=heroTurn?b.playerTime:b.enemyTime
  const enemyWait=()=>100/e.speed/(b.used.taunt>b.enemyRound?1.25:1)/(b.frost>b.enemyRound ? .75:1)*(hasTrait('frenzy') && b.hp<=e.max*.4 ? .75:1)
  const previousWait=enemyWait()
  const previousRate=attackRate(g,p.max)
  let retaliation=false, reflected=false, magicBonus=false, quickCharge=false
  let directLoss=0, instant=false
  let spareAction=false
  const extraRequests=new Set<string>()
  const messages:string[]=[]
  b.report.actions++
  b.side=heroTurn?'hero':'foe'

  function shield(amount:number,name?:string,skill?:Skill) {
    const gained=addShield(b,p,amount)
    if (gained && job===2 && skill==='I') b.shields[b.shields.length-1].sanctuary=true
    if (gained) messages.push('护盾 +'+gained)
    if (gained || name) beats?.push({side:'hero',cue:'ward',label:name ?? '护盾',skill,shield:gained,charge:b.charge})
  }
  function relicShield(id:RelicId,amount:number) {
    trigger(relics[id].name)
    shield(amount,relics[id].name)
  }
  function gain(n=1) {
    b.charge=Math.min(jobs[job].cap,b.charge+n)
  }
  function spend(n=b.charge) {
    messages.push(jobs[job].resource+' −'+n)
    b.charge-=n
    if (job===1 && level===maxPassive) shield(mainAttack()*n*20/100,jobs[job].passive)
    if (relic('tide')) relicShield('tide',p.max*.18)
    return n
  }
  function recover(amount:number,label:string) {
    if (hasTrait('blight') && amount>0 && g.hp<p.max) {
      const reduction=foe.kind==='boss'?blightReduction.boss:blightReduction.elite
      amount*=(100-reduction)/100
      trigger(affixes.blight.name)
    }
    const value=heal(g,playerSupport(b,amount))
    if (value) {
      b.report.healed+=value
      count(b.report.recovery ??= {},label,value)
      messages.push(label+' +'+value)
    }
    return value
  }
  function healEnemy(amount:number,id:'drain'|'regen'|'spring'|'rebirth') {
    const value=Math.min(e.max-b.hp,Math.floor(amount))
    if (value<=0) return
    b.hp+=value
    if (id==='drain') count(b.used,'foeDrain',value)
    b.report.enemyHealed=(b.report.enemyHealed??0)+value
    trigger(affixes[id].name)
    messages.push(affixes[id].name+' · 敌方生命 +'+value)
    beats?.push({side:'foe',cue:'heal',label:affixes[id].name,healed:value})
  }
  function divineHeal(amount:number,skill?:string) {
    const book=skill && owns(g,'off2') && once('off2')
    return recover(amount*(100+grace.heal)/100*(book?1.3:1)*(b.shields.some(s=>s.sanctuary)?1.3:1),skill??'恩典回春')
  }
  // 按实损累计不足一点的吸血。用本场实收扣额度，击杀段也能生效。
  function drain(lost:number,type:Attack) {
    const leech=type==='direct' && relic('leech')
    const rate=(job===0 && level===maxPassive && type==='direct'?10
      :job===3 && type==='counter'?guardPower(level).drain:0)+(leech?4:0)
    if (!rate || !lost) return 0
    const units=(b.used.fraction??0)+lost*rate
    b.used.fraction=units%100
    const limit=job===0?Infinity:Math.floor(p.max/10)-(b.used.drain??0)
    const value=recover(Math.min(Math.floor(units/100),limit),'吸血')
    if (value) {
      count(b.used,'drain',value)
      if (leech) trigger(relics.leech.name)
      trigger('吸血')
    }
    return value
  }
  function mainAttack() {
    let pct=0
    if (b.report.item==='oil' && b.playerRound<=3) pct+=15
    if (b.buff>0 && b.buff>=b.playerRound) {
      if (job===1) pct+=(mastery('C')?40:30)*potency
      if (job===2) pct+=(mastery('D')?25:20)*blessing
    }
    const base=job===1||job===2?p.mag:p.atk
    return base*(100+pct)/100
  }
  function foePower(magic:boolean) {
    const weakened=b.weaken>0 && b.weaken>=b.enemyRound
    return (magic?e.mag:e.atk)*(1-(weakened?(mastery('A') ? .35:.28)*blessing:0))
  }
  function foeDefense() {
    const fracture=b.fracture>b.enemyRound?(mastery('D') ? .32:.25):0
    const scroll=b.report.item==='scroll' && b.enemyRound<3 ? .3:0
    return e.def*(1-Math.max(fracture,scroll))
  }

  // 只有原招能导致对方即时反击。反击、追加和协助不能递归触发另一轮。
  function strike(raw:number, name:string, type:Attack, cue:Beat['cue'], bonus=0, pierce=0, part=1, buildsCombo=false, skill?:Skill) {
    if (!alive()) return false
    if (chance(e.dodge,3)) {
      beats?.push({side:'hero',cue,label:name,skill,part,missed:true,charge:b.charge})
      messages.push('敌人闪避')
      return false
    }
    const focused=type==='direct' && relic('focus') && once('focus')
    if (focused) trigger(relics.focus.name)
    const critical=focused || type!=='wolf' && chance(p.crit,1)
    const blocked=chance(e.block+(b.posture>b.enemyRound?30:0),5)
    const defense=foeDefense()*(1-Math.min(p.pen+pierce,70)/100)
    let damage=Math.max(1,raw*(1+bonus)*(critical?p.critDmg/100:1)*100/(100+defense))
    if (relic('hunter') && b.hp>e.max*.8) {
      damage*=1.16
      trigger(relics.hunter.name)
    }
    if (relic('execution') && b.hp<=e.max*.3) {
      damage*=1.24
      trigger(relics.execution.name)
    }
    if (relic('ward') && b.shields.length) {
      damage*=1.2
      trigger(relics.ward.name)
    }
    if (relic('candle') && b.weaken>b.enemyRound) {
      damage*=1.25
      trigger(relics.candle.name)
    }
    if (blocked) damage*=.5
    if (b.kind==='herald' && b.enemyRound<2) damage*=.9
    if (hasTrait('shell') && part>1) {
      damage*=.7
      trigger(affixes.shell.name)
    }
    if (hasTrait('plating') && b.hp>e.max*.7) {
      damage*=.8
      trigger(affixes.plating.name)
    }
    if (hasTrait('parry') && critical) {
      damage*=.7
      trigger(affixes.parry.name)
    }
    if (hasTrait('tenacity') && b.hp<=e.max*.3) {
      damage*=.8
      trigger(affixes.tenacity.name)
    }
    if (hasTrait('boulder') && damage>e.max*.08) {
      damage=e.max*.08+(damage-e.max*.08)*.25
      trigger(affixes.boulder.name)
    }
    if (hasTrait('temper')) {
      const layers=b.used.temper??0
      damage*=1-layers*.03
      if (type==='direct' && layers<8) {
        count(b.used,'temper')
        trigger(affixes.temper.name)
      }
    }
    const hit=Math.round(damage)
    let lost=Math.min(b.hp,Math.max(0,hit-b.armor))
    const rebirth=hasTrait('rebirth') && lost===b.hp && once('rebirth')
    if (rebirth) lost=b.hp-1
    if (hasTrait('endure') && lost===b.hp && once('endure')) {
      lost=b.hp-1
      trigger(affixes.endure.name)
      messages.push('敌方不屈 · 保留 1 生命')
    }
    const absorbed=Math.min(hit,b.armor)
    b.armor=Math.max(0,b.armor-hit)
    const old=b.hp
    b.hp-=lost
    if (type==='direct') directLoss+=lost
    count(b.report.damage,name,lost)
    messages.push((type==='direct'?'':name+' ')+(critical?'暴击 ':'')+(blocked?'敌方格挡 ':'')+'−'+lost)
    if (buildsCombo) {
      if (relic('twinFlame')) {
        gain(2)
        trigger(relics.twinFlame.name)
      } else gain()
      // 终结消耗连击，已经提起的攻速保留到本场结束。
      b.used.tempo=Math.min(10,(b.used.tempo??0)+1)
    }
    const recovered=drain(lost,type)
    beats?.push({side:'hero',cue,label:name,skill,part,critical,guarded:blocked,damage:lost,absorbed,charge:b.charge,recovered})
    if (rebirth) healEnemy(e.max*.18,'rebirth')
    // 半血护盾从下一段起吸收伤害，首领转阶段不会重置。
    if (b.hp>0 && (hasTrait('rally') || hasTrait('reforged')) && b.hp<=e.max*.5 && once('rally')) {
      const label=hasTrait('reforged')?affixes.reforged.name:affixes.rally.name
      const value=Math.floor(e.max*.12)
      b.armor+=value
      trigger(label)
      messages.push(label+' · 敌方护盾 +'+value)
      beats?.push({side:'foe',cue:'ward',label,shield:value})
    }
    if (b.hp>0 && hasTrait('frenzy') && b.hp<=e.max*.4 && once('frenzy')) {
      trigger(affixes.frenzy.name)
      messages.push('狂热 · 敌人加速')
    }
    if (type==='direct' && relic('fangs')) {
      count(b.used,'fangHits')
      if (b.used.fangHits%4===0) relicShield('fangs',Math.max(p.atk,p.mag)*.65)
    }
    if (b.hp>0 && old>e.max*.3 && b.hp<=e.max*.3 && owns(g,'ring') && once('ring')) {
      b.dawn=true
      trigger('破晓')
    }
    if (b.hp>0 && blocked && type==='direct' && !retaliation && ['herald','zero','captain'].includes(b.kind)) {
      retaliation=true
      receive(.6*foePower(false)+.5*foeDefense(),false,0,'counter',true)
    }
    if (type==='direct' && !reflected && alive()) {
      if (hasTrait('spikes') && lost) counterTrait('spikes',.25)
      if (hasTrait('reprisal') && critical) counterTrait('reprisal',.45)
      if (hasTrait('ambush') && once('ambush')) counterTrait('ambush',.65)
    }
    return true
  }

  function counterTrait(id:'spikes'|'ambush'|'reprisal'|'reflect',factor:number) {
    reflected=true
    trigger(affixes[id].name)
    const magic=e.mag>e.atk
    const power=foePower(magic)*factor
    receive(id==='reflect'?Math.min(power,directLoss*.3):power,magic,0,'counter',true,false,id)
  }

  function receive(raw:number, magic:boolean, part:number, cue:Beat['cue'], counter=false, dot=false, source?:AffixId) {
    if (!alive()) return false
    const label=source?affixes[source].name:dot?'灼烧':counter?'敌方反击':b.last
    const shadow=b.used.shadow>b.playerRound
    const enhanced=!dot && b.used.evadeTokens>0
    if (enhanced) b.used.evadeTokens--
    if (!dot && chance(p.dodge+(enhanced?50:0)+(shadow?(mastery('G')?35:25):0),0)) {
      beats?.push({side:'foe',cue,label,part:part+1,missed:true})
      messages.push('闪避')
      if (job===0) {
        b.used.evaded=1
        if (shadow && !counter) strike(mainAttack()*.8,'残影追击','extra','backslash')
      }
      return false
    }
    const critical=!dot && chance(e.crit,4)
    const stance=job===3 && b.buff>b.playerRound ? (mastery('B')?16:12) : 0
    const guaranteed=b.guard
    const taunting=b.used.taunt>(heroTurn?b.enemyRound:b.enemyRound-1)
    const blockRate=Math.min(70,p.block+stance+(taunting?(mastery('H')?28:20):0))
    // 基础格挡为零的职业也能用铆钉。闪避、反击和持续伤害不消耗首次格挡。
    const spikeBlock=!dot && !counter && relic('spike') && once('spikeBlock')
    const blocked=!dot && (spikeBlock || b.guard || b.used.oath>0 || chance(pressure?blockRate/2:blockRate,2))
    const iron=b.iron>0 && (heroTurn?b.iron>b.enemyRound:b.iron>=b.enemyRound)
    let armor=iron?p.def*(mastery('A')?2.4:2):p.def
    if (hasTrait('pierce') && !dot) {
      armor*=.7
      trigger(affixes.pierce.name)
    }
    if (hasTrait('siege') && !dot && !counter && b.used.attacks<=2) armor*=.3
    let amount=Math.max(1,raw*(critical?e.critDmg/100:1)*100/(100+armor*(1-e.pen/100)))
    if (!dot && hasTrait('executioner') && g.hp<=p.max*.4) {
      amount*=1.2
      trigger(affixes.executioner.name)
    }
    if (!dot && hasTrait('breaker') && b.shields.length) {
      amount*=1.25
      trigger(affixes.breaker.name)
    }
    if (blocked) {
      amount*=job===3?0:.5
      if (!b.guard && b.used.oath>0) b.used.oath--
      b.guard=false
      trigger(job===3?'完全格挡':'格挡')
    }
    if (part>0 && owns(g,'plate')) amount*=.85
    if (!dot && job===2 && b.buff>b.playerRound) amount*=1-(mastery('D') ? .2:.15)*blessing
    if (!dot && b.used.vow>b.playerRound) amount*=mastery('I') ? .75 : .82
    if (amount && !dot && magic && owns(g,'lamp') && once('lamp')) amount*=.5
    if (amount && !dot && !magic && owns(g,'ticket') && once('ticket')) amount*=.8
    if (!dot && amount>0 && relic('padding') && once('padding')) {
      amount*=.65
      trigger(relics.padding.name)
    }
    let rawTaken=Math.round(amount)
    let absorbed=0
    while (b.shields.length && rawTaken>0) {
      const front=b.shields[0]
      const v=Math.min(front.amount,rawTaken)
      front.amount-=v
      absorbed+=v
      rawTaken-=v
      if (!front.amount) b.shields.shift()
    }
    b.report.shielded+=absorbed
    if (rawTaken>=g.hp && b.report.item==='revive' && once('revive')) {
      rawTaken=g.hp-1
      trigger('自动急救')
      messages.push('自动急救')
    }
    const last=g.hp
    g.hp=Math.max(0,g.hp-rawTaken)
    b.report.received+=last-g.hp
    let impact:Beat|undefined
    if (beats) {
      impact={side:'foe',cue,label,part:part+1,critical,guarded:blocked,damage:last-g.hp,absorbed,charge:b.charge}
      beats.push(impact)
    }
    messages.push((dot || counter?label+' ':'')+(blocked && job===3?'完全格挡':
      (blocked?'格挡 ':'')+(absorbed?'盾吸收 '+absorbed+' ':'')+'生命 −'+(last-g.hp)))
    if (!alive()) return true
    if (hasTrait('drain') && !dot && last>g.hp) {
      const remaining=Math.floor(e.max*.1)-(b.used.foeDrain??0)
      healEnemy(Math.min((last-g.hp)*.25,remaining),'drain')
    }
    if (last>g.hp && g.hp<=p.max*.3 && relic('lifeline') && once('lifeline')) relicShield('lifeline',p.max*.12)
    if (last>=p.max*.5 && g.hp<p.max*.5 && owns(g,'cloak')) extraRequests.add('cloak')
    if (!dot && job===2 && last>g.hp) {
      const value=divineHeal(mainAttack()*.08)
      if (impact) impact.recovered=value
      if (value) trigger('恩典回春')
      if (value && relic('chime') && once('chime')) {
        gain(2)
        if (impact) impact.charge=b.charge
        trigger(relics.chime.name)
      }
    }
    if (!dot && job===3) {
      if (blocked) b.used.blocked=1
      const seal=blocked && owns(g,'seal3') && once('seal3')
      const shout=b.shout>0 && (counter?b.shout>b.enemyRound:b.shout>=b.enemyRound)
      gain(1+Number(shout)+Number(seal)+Number(guaranteed && mastery('Y')))
      if (impact) impact.charge=b.charge
      if (blocked && relic('buckle')) {
        const value=recover(p.max*.015,relics.buckle.name)
        if (value) trigger(relics.buckle.name)
        if (impact) impact.recovered=value
      }
      if (blocked && !counter) {
        const extra=owns(g,'off3') && once('off3')
        trigger('防御反击')
        strike((mainAttack()*.25+p.def*.3)*(extra?1.5:1)*(taunting?1.6:1),'防御反击','counter','counter')
      }
    }
    if (blocked && !counter && relic('spike') && alive()) {
      trigger(relics.spike.name)
      strike(p.def*.8,relics.spike.name,'extra','counter')
    }
    if (absorbed && relic('thorns') && alive()) {
      trigger(relics.thorns.name)
      strike(absorbed*2,relics.thorns.name,'extra','counter')
    }
    return !(blocked && job===3)
  }

  function usable(key:Skill) {
    if (!g.learned[key] || (b.cooldown[key]??0)>b.playerRound) return false
    if (key==='E') return !fired(b,'barrier')
    if (key==='X') return b.charge>=jobs[job].finisherCost && (job!==1 || !!b.lastSpell)
    if (key==='Y') return job===1?['L','U'].includes(b.enemyCast):!!b.enemyCast
    if (key==='U') return job===0?b.charge>=8:job===1?b.charge>=5:
      b.charge>=2 && (job===2?g.hp<p.max*.65:fired(b,'blocked'))
    if (key==='V') return job===0?fired(b,'evaded'):job===1?b.charge>=2 && g.hp<p.max*.5 && !b.shields.length:
      job===2?b.charge>=2 && b.weaken>b.enemyRound:b.charge>=3 && g.hp<p.max*.35 && !fired(b,'lastStand')
    if (job===2 && key==='H') return b.charge<jobs[job].cap && g.hp>1
    if (job===2 && (key==='B'||key==='C')) return g.hp<p.max && (key==='B'||b.charge>=3)
    return true
  }
  function choose() {
    const row=g.presets[g.preset]
    if (b.casting!==null) {
      if (spareAction) return { key:null, slot:-1, releasing:false }
      const slot=b.casting
      b.casting=null
      return { key:(job===0?'F':slot===-1?'X':'B') as Skill, slot, releasing:true }
    }
    if (!spareAction) {
      for (const key of row.slice(4)) if (key && usable(key)) return { key, slot:-1, releasing:false }
    }
    // 只在实际出招时移动指针，条件技和普攻都保留原来的循环位置。
    for (let i=0; i<4; i++) {
      const slot=(b.nextActive+i)%4
      const key=row[slot]
      if (key && usable(key)) {
        b.nextActive=(slot+1)%4
        return { key, slot, releasing:false }
      }
    }
    return { key:null,slot:-1,releasing:false }
  }

  function playHero() {
    if (!spareAction) {
      b.playerRound++
      if (b.burn>0) {
        b.burn--
        receive(foePower(true)*.15,true,0,'fire',false,true)
        if (!alive()) { b.last='灼烧';return }
      }
    }
    if (!spareAction && b.used.starwall>=b.playerRound) shield(mainAttack()*potency*.2,'星界壁垒')
    if (!spareAction && job===3 && b.buff>=b.playerRound) {
      const value=recover(p.max*(mastery('B') ? .015:.01),'守城恢复')
      if (value) beats?.push({side:'hero',cue:'heal',label:'守城恢复',healed:value})
    }
    if (!spareAction && relic('bandage') && b.playerRound%4===0) {
      const value=recover(p.max*.03,relics.bandage.name)
      if (value) {
        trigger(relics.bandage.name)
        beats?.push({side:'hero',cue:'heal',label:relics.bandage.name,healed:value})
      }
    }
    retaliation=false
    reflected=false
    directLoss=0
    const {key,slot,releasing}=choose()
    // 闪避和格挡只给下个正常行动的条件位一次机会，不把旧反应留到冷却结束。
    if (!spareAction) {
      if (b.used.evaded) b.used.evaded=0
      if (b.used.blocked) b.used.blocked=0
    }
    const skill=key ? skills[job][key] : null
    const echo=job===1 && key==='X'
    const spell=echo?b.lastSpell!:key
    const charging=!releasing && (job===1 && spell==='B' || job===0 && key==='F')
    const name=echo?skills[1].X.name+' · '+skills[1][spell!].name:skill?.name ?? '普通攻击'
    const active=!!key && isActive(key)
    const cast=(healed?:number)=>beats?.push({side:'hero',cue:heroCue(job,key),label:name,skill:key??undefined,healed,charge:b.charge})
    if (spareAction) messages.push('额外行动 · '+name)
    else b.last=name
    const boost=!!key && mastery(key)
    const a=mainAttack()
    const hands=g.equipped.主手 && g.equipped.第二主手 ? 2:1
    let blows:number[]=[]
    let status=''
    const desperate=relic('dice') && g.hp<=p.max*.45
    let restored=0
    if (job===2) {
      // 恩典在神术完成时回一笔，先按施放前存量计算消耗技能。
      const spent=key==='C'||key==='X'?spend():key==='U'||key==='V'?spend(2):0
      if (key) gain()
      if (key && !spent && relic('hymn')) {
        gain()
        trigger(relics.hymn.name)
      }
      if ((key==='B'||key==='C') && owns(g,'seal2') && once('seal2')) gain()
      if (!key) blows=[a*.95]
      if (key==='A') { b.weaken=b.enemyRound+3;messages.push('双攻降低');cast() }
      if (key==='B' || key==='C') {
        restored=divineHeal(key==='B'?a*(boost?1.2:.95):a*spent*(boost?1.05:.85),name)
        cast(restored)
      }
      if (key==='D') { b.buff=b.playerRound+4;messages.push('法攻与减伤提升');cast() }
      if (key==='X') blows=[a*(1+spent*(boost ? .9:.75))]
      if (key==='Y') { blows=[a*(boost?1.15:.9)];status='cut' }
      if (key==='F') blows=[a*(boost?1.65:1.35)]
      if (key==='G') { b.used.penance=4;messages.push('神圣灼烧 ×4');cast() }
      if (key==='H') {
        const cost=Math.min(g.hp-1,Math.ceil(g.hp*(boost ? .05 : .08)))
        g.hp-=cost
        b.report.received+=cost
        messages.push('奉献 −'+cost)
        gain(2)
        beats?.push({side:'hero',cue:'buff',skill:key,label:name,damage:cost,charge:b.charge})
      }
      if (key==='I') shield(a*(boost?1.35:1.05),name,key)
      if (key==='U') {
        restored=divineHeal(a*(boost ? .95 : .75),name)
        beats?.push({side:'hero',cue:'heal',skill:key,label:name,healed:restored,charge:b.charge})
        blows=[a*(boost?1.85:1.5)]
      }
      if (key==='V') {
        blows=[a*(boost?2.25:1.8),...Array(b.used.penance??0).fill(a*(mastery('G') ? .56 : .45))]
        b.used.penance=0
      }
    } else if (job===0) {
      if (!key) blows=Array(hands).fill(a*.55)
      if (key==='A') blows=Array(2*hands).fill(a*(boost ? .44:.38))
      if (key==='B') { b.buff=b.playerRound+5;messages.push('速度提升');cast() }
      if (key==='C') blows=Array(3*hands).fill(a*(boost ? .35:.3))
      if (key==='D') { blows=Array(hands).fill(a*(boost ? .65:.55));status='break' }
      if (key==='X') {
        spend()
        if (relic('crescent')) {
          gain(8)
          trigger(relics.crescent.name)
        }
        blows=Array(12).fill(a*(boost ? .56:.48))
      }
      if (key==='Y') { blows=Array(hands).fill(a*(boost ? .6:.45));status='cut' }
      if (key==='F') {
        if (charging) {
          b.casting=slot
          messages.push('居合蓄力')
          beats?.push({side:'hero',cue:'charge',label:'蓄力 · '+name,skill:key,charge:b.charge})
        } else blows=[a*(boost?3.9:3.2)]
      }
      if (key==='G') { b.used.shadow=b.playerRound+3;messages.push('残影护身');cast() }
      if (key==='H') blows=[a*(boost?1.95:1.65)*(b.hp>e.max*.7?1.6:1)]
      if (key==='I') blows=Array(3).fill(a*(boost ? .5 : .42))
      if (key==='U') { spend(8);blows=Array(5).fill(a*(boost ? .51 : .42)) }
      if (key==='V') { gain(4);blows=[a*(boost?2.3:1.85)] }
    } else if (job===1) {
      // 重施从原招读取倍率与弹道。扣魔、冷却只在起手发生，蓄力结束才算施法完成。
      if (echo && !releasing) spend(jobs[job].finisherCost)
      if (key==='U'||key==='V') spend(key==='U'?5:2)
      if (key && !echo && !charging) {
        gain()
        if (key==='A'||key==='B') b.lastSpell=key
      }
      const power=a*potency*(echo && boost?1.2:1)
      if (!key) blows=[a*.45]
      if (spell==='A') blows=Array(3+star.bolts).fill(power*(mastery('A')?star.masteredBolt:star.bolt)/100)
      if (spell==='B') {
        if (charging) {
          b.casting=slot
          messages.push('陨石蓄力')
          beats?.push({side:'hero',cue:'charge',label:'蓄力 · '+name,skill:key??undefined,charge:b.charge})
          if (relic('comet')) relicShield('comet',a*1.5)
          if (relic('hourglass') && b.shields.length) {
            quickCharge=true
            trigger(relics.hourglass.name)
          }
        } else blows=[power*(mastery('B')?4.15:3.5)*(1+star.meteor/100)]
      }
      if (key==='C') { b.buff=b.playerRound+3;messages.push('法攻提升');cast() }
      if (key==='D') { b.haste=b.playerRound+3;messages.push('咏唱加速');cast() }
      if (key==='E') {
        b.used.barrier=1
        shield(power*(boost?1.3:1)*(owns(g,'off1')?1.25:1),name,key)
      }
      if (key==='Y') { blows=[power*(boost?1.4:1)];status='cut' }
      if (key==='F') { gain();blows=[power*(boost?1.5:1.2)] }
      if (key==='G') { b.used.starwall=b.playerRound+3;shield(power*(boost?1.15:.9),name,key) }
      if (key==='H') {
        const cost=Math.floor(shieldTotal(b)/2)
        let left=cost
        while (left>0) {
          const front=b.shields[0], paid=Math.min(left,front.amount)
          front.amount-=paid
          left-=paid
          if (!front.amount) b.shields.shift()
        }
        messages.push('引爆护盾 '+cost)
        if (cost) beats?.push({side:'hero',cue:'charge',label:name,skill:key,absorbed:cost,charge:b.charge})
        blows=[power*(boost?1.55:1.25)+cost*1.6]
      }
      if (key==='I') {
        blows=[power*(boost?1.45:1.2)]
        if (b.shields.length) blows.push(power*(boost ? .95 : .75))
        else shield(power*(boost ? .8 : .6),name,key)
      }
      if (key==='U') blows=Array(8).fill(power*(boost ? .55 : .45))
      if (key==='V') shield(power*(boost?2.3:1.85),name,key)
    } else {
      if (!key) blows=[a]
      if (key==='A') { b.iron=b.enemyRound+4;messages.push('防御提高');cast() }
      if (key==='B') { b.buff=b.playerRound+4;messages.push('格挡与恢复提升');cast() }
      if (key==='C') blows=[a*.8+p.def*(boost ? .85:.6)]
      if (key==='D') { b.shout=b.enemyRound+(boost?5:3);messages.push('受击意志翻倍');cast() }
      if (key==='X') {
        const percent=boost?judgmentDefense.mastered:judgmentDefense.base
        blows=[a+p.def*spend()*(percent/100)]
      }
      if (key==='Y') { b.guard=true;messages.push('下次必定格挡');cast() }
      if (key==='F') shield(p.def*(boost?2.25:1.8),name,key)
      if (key==='G') blows=[a*.8+p.def*(boost?1.85:1.5)]
      if (key==='H') { b.used.taunt=b.enemyRound+3;messages.push('敌方加速，格挡与反击增强');cast() }
      if (key==='I') { gain(2);b.used.vow=b.playerRound+3;messages.push('誓约减伤');cast() }
      if (key==='U') { spend(2);blows=[p.def*(boost?2.3:1.85)] }
      if (key==='V') { spend(3);b.used.lastStand=1;shield(p.max*(boost ? .4 : .32),name,key) }
      if ((key==='A'||key==='B') && relic('oath')) {
        b.used.oath=2
        trigger(relics.oath.name)
      }
    }
    if (!key) trigger(name)
    // 蓄力在起手时进入冷却，落地不再扣资源或刷新冷却。
    if (key && skill && !releasing) {
      let cd=skillCooldown(job,key,boost,level)
      if (active && key!=='E' && hasTrait('seal')) {
        cd++
        trigger(affixes.seal.name)
      }
      if (boost && active && (charging || blows.length) && owns(g,'watch') && once('watch')) cd--
      b.cooldown[key]=b.playerRound+cd+1
      trigger(name)
    }
    if (charging) return
    if (key==='X' && relic('drum')) {
      gain(3)
      delete b.cooldown.X
      trigger(relics.drum.name)
    }
    if (active && !blows.length && !spareAction && relic('pendulum') && (b.used.pendulum??0)<2) extraRequests.add('pendulum')
    if (active && slot===3 && owns(g,'eleventh') && (b.used.eleventh??0)<3) extraRequests.add('eleventh')
    let bonus=0, penetration=job===0 && key==='F'?30:0
    if (blows.length && key) {
      if (job===2 && foes[b.kind].species==='不死') bonus+=.2
      if (active && b.dawn) { b.dawn=false;bonus+=.4 }
      if (releasing && owns(g,'seal1') && once('seal1')) penetration+=15
    }
    const buildsCombo=job===0 && key!=='X' && key!=='U'
    let hits=0, landedPower=0
    for (const [i,value] of blows.entries()) {
      if (!alive()) return
      if (strike(value,name,'direct',heroCue(job,spell,i+1),bonus,penetration,i+1,buildsCombo,key??undefined)) {
        hits++
        landedPower+=value
        if (job===0 && level===maxPassive) {
          count(b.used,'bladeHits')
          if (b.used.bladeHits%12===0) {
            count(b.used,'evadeTokens')
            trigger('强化闪避')
          }
        }
        if (job===1 && star.bolts && (spell==='A'||key==='U')) {
          count(b.used,'boltHits')
          if (b.used.boltHits%6===0) gain()
        }
        if (job===1 && spell==='A' && relic('prism')) {
          count(b.used,'prismHits')
          if (b.used.prismHits%3===0) {
            gain()
            trigger(relics.prism.name)
            strike(a,relics.prism.name,'extra','pursuit')
          }
        }
      }
    }
    if (!alive()) return
    // 镜返按整招原始刀段的实损结算一次，追击、反击和幻狼都不计入。
    if (directLoss && hasTrait('reflect')) {
      counterTrait('reflect',.8)
      if (!alive()) return
    }
    if (key && !active && owns(g,'compass') && once('compass')) shield(p.max*.06)
    if (key && active && (hits || restored) && relic('mirror') && once('mirror')) {
      delete b.cooldown[key]
      b.nextActive=slot
      trigger(relics.mirror.name)
    }
    if (restored && relic('chalice')) {
      trigger(relics.chalice.name)
      strike(restored*2,relics.chalice.name,'extra','judgment')
    }
    if (!hits) return
    if (job===0 && key==='I') b.used.windcut=1
    if (status==='break') { b.fracture=b.enemyRound+3;messages.push('破甲') }
    if (status==='cut') { b.enemyCast='';messages.push('打断') }
    if ((status==='cut' || releasing) && owns(g,'gavel')) extraRequests.add('gavel')
    const follow=(v:number,label:string,cue:Beat['cue']=heroCue(job,null)) => {
      if (!alive()) return
      trigger(label)
      strike(v,label,cue==='wolf'?'wolf':'extra',cue)
    }
    if (active && owns(g,'broken') && once('broken')) follow(a*.6,'王之残响')
    if (hits>=2 && owns(g,'roundTrip') && (b.used.roundTrip??0)<3) {
      count(b.used,'roundTrip')
      follow(Math.max(p.atk,p.mag,a)*.45,'双程车票')
    }
    if (buildsCombo && b.charge>=4 && owns(g,'off0') && once('off0')) follow(a*.6,'双刃共鸣','backslash')
    if (buildsCombo) {
      for (let i=8;i<=b.charge && alive();i+=8) {
        const first=once('pursuit')
        const sharpened=relic('whetstone')
        if (sharpened) trigger(relics.whetstone.name)
        follow(a*.45*(sharpened?1.5:1),'趁胜追击','pursuit')
        if (first && owns(g,'seal0')) magicBonus=true
      }
    }
    // 以下效果只由原招触发，追加命中不派生下一轮。
    const power=Math.max(p.atk,p.mag)
    const singleWeapon=Boolean(g.equipped.主手)!==Boolean(g.equipped.第二主手)
    if (relic('loneBlade') && singleWeapon) follow(a*1.8,relics.loneBlade.name,'backslash')
    if (desperate) follow(landedPower,relics.dice.name,'pursuit')
    if (!key && relic('blank') && g.presets[g.preset].slice(0,4).filter(Boolean).length<=2) {
      for (const k of Object.keys(b.cooldown) as Skill[]) {
        const ready=b.cooldown[k]!
        if (isActive(k) && ready>b.playerRound) b.cooldown[k]=ready-1
      }
      follow(power*1.5,relics.blank.name)
    }
    if (relic('purse') && once('purse')) {
      const feathers=Math.min(4,Math.floor(g.gold/80))
      for (let i=0;i<feathers && alive();i++) follow(power*.8,relics.purse.name,'pursuit')
    }
    if (relic('wolf')) follow(power*.7,relics.wolf.name,'wolf')
  }

  function playFoe() {
    b.enemyRound++
    if (b.used.penance>0) {
      b.used.penance--
      b.last='神圣灼烧'
      strike(mainAttack()*(mastery('G') ? .56 : .45),b.last,'extra','holy',foes[b.kind].species==='不死' ? .2 : 0,0,1,false,'G')
      if (!alive()) return
    }
    if (hasTrait('regen') && (b.enemyRound===3 || b.enemyRound===6)) healEnemy(e.max*.05,'regen')
    if (hasTrait('spring') && b.enemyRound%2===0 && b.enemyRound<=6) healEnemy(e.max*.08,'spring')
    if (hasTrait('siphon') && (b.enemyRound===2 || b.enemyRound===4) && b.charge) {
      // 被夺取的资源不计为玩家主动消耗，不能触发潮汐印记。
      const loss=Math.ceil(b.charge/2)
      b.charge-=loss
      trigger(affixes.siphon.name)
      messages.push('噬魂 · '+jobs[job].resource+' −'+loss)
      beats?.push({side:'foe',cue:'buff',label:affixes.siphon.name,charge:b.charge})
    }
    const rotation=foes[b.kind].rotation
    let action=b.enemyCast
    if (action) b.enemyCast=''
    else if (b.kind==='echo' && b.hp<=e.max*.3 && once('echo')) action='V'
    else if (b.kind==='captain' && b.hp<e.max*.3 && once('captain')) action='C'
    else if (b.kind==='zero' && b.hp<e.max*.3 && once('zero')) action='Z'
    else {
      action=rotation[b.nextEnemy++%rotation.length]
      if ('GLMU'.includes(action)) {
        b.enemyCast=action
        b.last='蓄力 · '+attackName[action]
        beats?.push({side:'foe',cue:'charge',label:b.last})
        if (action==='U') g.flags['secret:throne']=true
        messages.push('敌方正在蓄力')
        return
      }
    }
    if (action==='Z' || action==='V') g.flags['secret:'+b.kind]=true
    const fire=foes[b.kind].art==='flame'
    const magic=fire || b.kind==='core' || action==='U'
    b.last=action==='A' && magic?'火弹':action==='D' && foes[b.kind].art!=='hound'?'双斩':attackName[action]
    if (action==='T') {
      b.posture=b.enemyRound+3
      beats?.push({side:'foe',cue:'ward',label:b.last})
      messages.push('敌方格挡提高')
      return
    }
    if (action==='C') {
      const shield=Math.floor(e.max*.18)
      b.armor+=shield
      beats?.push({side:'foe',cue:'ward',label:b.last,shield})
      messages.push('敌方护盾 +'+b.armor)
      return
    }
    const factor:Record<string,number>={ A:1,W:1.05,X:1.25,D:b.kind==='shattered' ? .75:.6,F:1,Y:1.15,G:2.3,L:2.35,M:2.2,U:3,V:1.8,Z:1.75 }
    // 蓄力起手和纯防御不计为攻击。双斩的两段共用一次攻击序号。
    count(b.used,'attacks')
    const attacks=b.used.attacks
    const hunt=hasTrait('hunt') && b.enemyRound%3===0
    if (hunt) {
      trigger(affixes.hunt.name)
      messages.push('追猎 · 强击')
    }
    let power=foePower(magic)*factor[action]*(hunt?1.5:1)
    if (hasTrait('heavy') && once('heavy')) {
      power*=1.35
      trigger(affixes.heavy.name)
    }
    if (hasTrait('siege') && attacks<=2) {
      power*=1.25
      trigger(affixes.siege.name)
      messages.push('破军')
    }
    if (hasTrait('wrath') && b.hp<=e.max*.3) {
      power*=1.25
      trigger(affixes.wrath.name)
    }
    for (let n=0;n<(action==='D'?2:1) && alive();n++) {
      if (receive(power,magic,n,foeCue(foes[b.kind].art,action,n+1)) && action==='F') b.burn=2
    }
    const follow=hasTrait('double') && attacks<=3?'double'
      :hasTrait('pursuit') && attacks%2===0?'pursuit':null
    if (follow && alive()) {
      trigger(affixes[follow].name)
      receive(foePower(magic)*(follow==='double' ? .6:.45),magic,0,'pursuit',true,false,follow)
    }
    if (hasTrait('flash') && (attacks===1 || attacks===3) && alive()) {
      instant=true
      trigger(affixes.flash.name)
      messages.push('瞬步 · 立即行动')
    }
  }

  function transition() {
    if (!alive() || foeMap[b.target]!=='throne') return
    const [shatter,decree]=throneThresholds
    const stage=b.hp<=e.max*decree?2:b.hp<=e.max*shatter?1:0
    if (stage<=b.phase) return
    b.phase=stage
    b.kind=throneForms[stage]
    Object.assign(e,enemyStats(g,foe,b.kind))
    b.nextEnemy=0
    b.enemyCast=''
    b.report.triggers[throneWatch.name+'强化']=stage
    messages.push('转阶段 · '+phases[stage]+' · '+throneWatch.name+' ×'+throneWatch.power[stage])
  }
  if (heroTurn) playHero()
  else playFoe()
  transition()
  if (alive()) {
    const extra=['gavel','cloak','pendulum','eleventh'].find(k=>extraRequests.has(k) && (k==='eleventh'||k==='pendulum'||!fired(b,k)))
    if (extra) {
      count(b.used,extra)
      trigger(extra==='pendulum'?relics.pendulum.name:gear[extra].name)
      spareAction=true
      playHero()
      transition()
    }
  }
  const rate=attackRate(g,p.max)
  if (heroTurn) {
    if (previousRate>1) trigger(relics.fury.name)
    const boost=job===0 ? (1+(b.used.tempo??0)*.02)*(b.buff>b.playerRound?(mastery('B')?1.4:1.3):1) : 1
    const echoTime=b.casting===-1 && star.meteor ? .5:1
    const castTime=job===1 && b.casting!==null ? (100-star.haste)/100*(quickCharge ? .6:1)*echoTime : 1
    const quick=job===1 && b.haste>b.playerRound ? 1-(mastery('D') ? .4:.3)*potency:1
    const delay=b.playerRound===1 ? (owns(g,'tracks') ? .85:1)*(relic('boots') ? .8:1) : 1
    const slow=alive()?slowFactor(b):1
    b.playerTime=time+100/p.speed/boost/rate*delay*slow*castTime*quick*(magicBonus ? .85:1)*(b.used.windcut ? .75 : 1)
    if (b.used.windcut) b.used.windcut=0
    // 速度或阶段改变只换算剩下的等待时间，不把对方的进度清零。
    b.enemyTime=time+Math.max(0,b.enemyTime-time)*enemyWait()/previousWait
  } else {
    const march=hasTrait('march') && b.enemyRound%2===0 && alive()
    if (march) trigger(affixes.march.name)
    b.enemyTime=instant?time:time+enemyWait()*(march ? .7:1)
    // 敌方出手期间的掉血、格挡回血与反击吸血，只影响我方尚未走完的行动条。
    if (rate!==previousRate || quickCharge) {
      b.playerTime=time+Math.max(0,b.playerTime-time)*previousRate/rate*(quickCharge ? .6:1)
    }
  }
  const caption=(heroTurn?'你':'敌')+' · '+b.last+'　'+messages.join(' / ')
  b.lines=[...b.lines.slice(-5),caption]
  if (!alive() || b.report.actions>=200) return settleBattle(g,b,foe)
}

/** 只还原挑战消耗，避免把途中损血一并撤销。战报和已发现的隐藏能力保留。 */
export function restoreChallenge(g:Run,r:BattleRecord,before:Battle['before']) {
  g.hp=r.start
  g.storedCharge=before.storedCharge
  g.prepared=before.prepared
  if (r.item) {
    give(g,r.item)
    r.refunded=true
  }
}

/** 奖励、离场、机关与日志跟随同一次行动保存，演出结束不再修改战果。 */
function settleBattle(g:Run,b:Battle,o:Site) {
  const r=b.report
  r.enemyLeft=b.hp
  if (g.hp<=0) {
    r.outcome='战败'
    g.pending='defeat'
    g.lastMessage='挑战'+o.title+'失败 · 已恢复至战前'
  } else if (b.hp<=0) {
    // 先按战前面板计算升级，再计守军的独立奖励，避免被动取整使升级数值与探查预告不符。
    r.experience=experienceFor(o)
    const reward=levelReward(g,r.experience)
    if (reward) {
      g.hp+=reward.hp
      r.levelUp='升至 '+reward.level+' 级 · '+reward.label+' · 自由属性点 +'+reward.points
    }
    g.experience+=r.experience
    g.kills++
    const growth=growthReward(o)
    if (growth) {
      const s=scenes[o.scene]
      grow(g,s.floor+'F '+o.title+'（'+(o.pos%s.width+1)+'，'+(Math.floor(o.pos/s.width)+1)+'）',growth.gain)
      r.growth=growth.label
    }
    if (hasRelic(g,'ember')) g.storedCharge=b.charge
    if (hasRelic(g,'ration')) {
      r.afterHeal=heal(g,12)
      if (r.afterHeal) count(r.triggers,relics.ration.name)
    }
    r.gold=rewardFor(o)
    earn(g,r.gold)
    remove(g,o)
    g.lastMessage='击败 '+o.title+' · 金币 +'+r.gold
    if (b.target==='f3.p'||b.target==='f3.q') {
      if (g.removed[sites['f3.p'].id] && g.removed[sites['f3.q'].id]) {
        remove(g,sites['f3.d'])
        g.lastMessage+=' · 军需库已开'
      } else g.lastMessage+=' · 一盏岗灯熄灭'
    }
    if (o.kind==='boss') {
      g.victory=true
      g.pending='throne'
      give(g,'stone')
      give(g,'pass')
      acquire(g,'seal'+g.job)
      g.lastMessage='密件 001 · 已结案'
    }
  } else {
    r.outcome='僵持'
    g.lastMessage='僵持 · 已恢复至战前，试试调整编排'
  }
  r.end=r.outcome==='僵持'?r.start:g.hp
  if (r.outcome!=='胜利') restoreChallenge(g,r,b.before)
  if (r.outcome==='胜利') {
    g.lastMessage+=' · 历练 +'+r.experience
    if (r.growth) g.lastMessage+=' · '+r.growth
    const diff=r.end-r.start
    if (diff) g.lastMessage+=' · 生命 '+(diff>0?'+':'')+diff
    if (r.levelUp) g.lastMessage=r.levelUp+'\n'+g.lastMessage
  }
  g.records=[r,...g.records.slice(0,19)]
  delete g.battle
  return r
}
