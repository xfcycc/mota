import type { ExtraSkill, Job, Run, Skill, Preset, SpellPath, Stats } from '../model'
export interface Profession {
  title: string
  style: string
  mentor: string
  epithet: string
  invitation: string
  answer: string
  motto: string
  gift: string
  resource: string
  specialty: string
  trait: string
  passive: string
  cap: number
  finisherCost: number
  base: Stats
  levelGain: Partial<Stats>
  task: string
  clue: string
  relic: string
  layouts: string[]
}

/** 职业基础未含初装和被动。格挡、暴击等使用百分点。 */
function base(max: number, atk: number, mag: number, def: number, speed: number, crit: number, dodge: number, block: number, pen: number): Stats {
  return { max, atk, mag, def, speed, crit, critDmg: 150, dodge, block, pen }
}
export const jobs: Profession[] = [
  {
    title: '剑客', style: '双刀连击', mentor: '桐人', epithet: '黑衣剑士', resource: '连击',
    invitation: '跟我学双刀？没官印示范，得挨我几下。',
    answer: '行。医药费从学费里扣。',
    motto: '剑给你。慢点来，我跟着你出招。',
    gift: '陆老爷子付过了。来，挑件见面礼。',
    specialty: '双刀交替出击，连击越多，攻速越快，还能追击。',
    trait: '双持普攻两刀，每刀 55% 物攻。每段命中积 1 连击，攻速 +2%，最高 +20%。每 8 连击追斩一刀，造成 45% 物攻伤害。',
    passive: '双刀流奥义', cap:24, finisherCost:24,
    base: base(700,40,20,26,105,8,5,3,0), task: '双刃的距离', clue: '3F 守城碑的双刃刻痕', relic: '成对的剑穗',
    levelGain: { max:16, atk:2 },
    layouts: ['ACBDXY','ACD-XY','BDACYX'],
  },
  {
    title: '魔法师', style: '蓄力爆发', mentor: '伊蕾娜', epithet: '灰之魔女', resource: '魔力',
    invitation: '我这儿没有官印示范。您愿意自己念咒吗？',
    answer: '愿意。念错了也归您教。',
    motto: '我写正面，背面给您试。纸够用。',
    gift: '当然。陆先生连赔偿金都替您备好了。来，挑件礼物。',
    specialty: '施法积攒魔力，能让飞弹或陨石再打一次。',
    trait: '施法获得 1 魔力，最多 5 点。普攻造成 45% 法攻伤害。',
    passive: '星辉共鸣', cap:5, finisherCost:3,
    base: base(520,25,58,14,95,5,3,0,5), task: '施法者的耐心', clue: '4F 货梯旁的残缺法阵', relic: '法阵校准页',
    levelGain: { max:24, mag:2 },
    layouts: ['EBCAXY','EADCXY','ECBDYX'],
  },
  {
    title: '牧师', style: '虚弱与复苏', mentor: '阿库娅', epithet: '水之女神', resource: '恩典',
    invitation: '跟我学神术？这儿没官印，没人替你动手哦。',
    answer: '那正好。拜托啦，女神大人！',
    motto: '伤口先洗干净。疼啊？那你掐我袖子嘛。',
    gift: '快挑一个！老陆说了，教会你，糖葫芦管够！',
    specialty: '神术削弱敌人、治疗自己，积攒的恩典也能用来反击。',
    trait: '施放神术获得 1 恩典，最多 5 点。直接受伤后恢复 8% 法攻的生命。对不死族的神术伤害 +20%。',
    passive: '神圣恩典', cap:5, finisherCost:3,
    base: base(650,32,38,24,100,5,2,3,0), task: '以光为盾', clue: '5F 箭阵前的临时救护站', relic: '避难箱祷文',
    levelGain: { max:16, mag:2 },
    layouts: ['ABDCXY','DAB-XY','BCADYX'],
  },
  {
    title: '骑士', style: '格挡反击', mentor: '阿尔托莉雅', epithet: '骑士王 · Saber', resource: '意志',
    invitation: '我的课不用官印。怎么举盾，由你自己决定。愿意吗？',
    answer: '愿意。小穗，往我身后站。',
    motto: '请稍等。我把披风挽起来，省得你又盯上它。',
    gift: '挑一件。学费陆先生已经付了，连她那份午饭一起。',
    specialty: '格挡可免伤并反击。受击积攒意志，防御越高，审判越强。',
    trait: '每次直接受击获得 1 意志，最多 5 点。格挡免伤并反击，造成 25% 物攻＋30% 防御的伤害。',
    passive: '不动如山', cap:5, finisherCost:4,
    base: base(850,32,18,41,85,5,0,15,0), task: '身后即是故乡', clue: '3F 守城碑的守城誓言', relic: '旧盾徽',
    levelGain: { max:24, def:1 },
    layouts: ['ACBDXY','C-A-XY','ABDCYX'],
  },
]

// 使用累计历练，超过本级门槛的部分直接计入下一级。
export const levelThresholds=[0,10,45,110,210,350,520,720,940,1180]
export function adventureProgress(experience:number) {
  const next=levelThresholds.findIndex(n=>n>experience)
  if (next<0) return {level:levelThresholds.length,current:0,needed:0,remaining:0}
  const start=levelThresholds[next-1]
  return {level:next,current:experience-start,needed:levelThresholds[next]-start,remaining:levelThresholds[next]-experience}
}

export const maxPassive=4
export const dualPower=(lv:number)=>({ weapon:[50,65,80,100][lv-1], speed:5+5*lv })
export const pathLabels={ missile:'飞弹专精', meteor:'陨石专精' }
export const spellPaths:SpellPath[]=['missile','meteor']
export const defaultSpellPaths=():SpellPath[]=>['meteor','missile','meteor']
export const starPower=(lv:number,path?:SpellPath)=>({
  effect:8*lv, cooldown:Math.floor(lv/2), haste:10*lv,
  bolts:path==='missile'?lv-1:0,
  bolt:lv>=2 && path==='missile'?55:46,
  masteredBolt:lv>=2 && path==='missile'?65:54,
  meteor:path==='meteor'?(lv-1)*12:0,
})
export const gracePower=(lv:number)=>({ heal:lv===maxPassive?55:10*lv, strength:10*lv, cooldown:lv===maxPassive?1:0 })
export const guardPower=(lv:number)=>({ health:5+5*lv, defense:15+5*lv, block:[5,12,25,39][lv-1], drain:lv===maxPassive?60:0 })
export const judgmentDefense={ base:65, mastered:110 }
export function passiveText(job:Job, lv:number, path?:SpellPath) {
  const full=lv===maxPassive
  if (job===0) {
    const d=dualPower(lv)
    return '双持武器各发挥 '+d.weapon+'% 属性，攻速 +'+d.speed+'%。'+(full?'直接伤害吸血 10%。每命中 12 段，下一次受击时闪避率提高 50 个百分点。':'')
  }
  if (job===1) {
    const m=starPower(lv,path)
    return '法术伤害、护盾量和增益强度 +'+m.effect+'%，蓄力时间 −'+m.haste+'%。'
      +(m.cooldown?'法术冷却 −'+m.cooldown+' 次行动。':'')
      +(full?'每消耗 1 魔力，获得 20% 法攻的护盾。':'')
      +(m.bolts?'魔法飞弹增至 '+(3+m.bolts)+' 枚。飞弹每命中 6 枚，获得 1 魔力。':m.meteor?'陨石伤害 +'+m.meteor+'%，重施时蓄力减半。':'')
  }
  if (job===2) {
    const h=gracePower(lv)
    return '治疗量 +'+h.heal+'%，祝福和虚弱效果 +'+h.strength+'%。'+(full?'治疗术和神恩祷言冷却各减 1 次行动。':'')
  }
  const k=guardPower(lv)
  return '生命上限 +'+k.health+'%，防御 +'+k.defense+'%，格挡率 +'+k.block+' 个百分点。'+(full?'反击吸血 '+k.drain+'%，每战最多恢复生命上限的 10%。':'')
}
export const extraKeys:ExtraSkill[]=['F','G','H','I','U','V']
export const skillKeys: Skill[] = ['A','B','C','D','X','Y','E',...extraKeys]
export const initialSkills=(job:Job):Skill[]=>job===1?['E','A','B','X']:['A','B','X']
export const presetNames = ['常用','速攻','攻坚']
export const mentorKeys = ['hall.A','hall.B','hall.C','hall.D']
export const isSkill = (v: unknown): v is Skill => skillKeys.includes(v as Skill)
export const isActive = (k: Skill) => !['X','Y','U','V'].includes(k)
export function defaultPreset(job: Job, index: number): Preset {
  return [...jobs[job].layouts[index]].map(k => isSkill(k) ? k : null)
}

export interface SkillInfo {
  name: string
  brief: string
  info: string
  upgraded: string
  cd: number
  masteredCd: number
}
type Spec = [name:string, brief:string, effect:(mastered:boolean)=>string, cooldown:number|[number,number]]
function define(rows: Spec[], extra:Spec[]): Record<Skill, SkillInfo> {
  const keys=[...skillKeys.slice(0,rows.length),...extraKeys]
  return Object.fromEntries([...rows,...extra].map(([name, brief, effect, cooldown], i) => {
    const [cd,masteredCd]=typeof cooldown==='number'?[cooldown,cooldown]:cooldown
    return [keys[i],{name,brief,info:effect(false),upgraded:effect(true),cd,masteredCd}]
  })) as Record<Skill, SkillInfo>
}
export function skillCooldown(job:Job,key:Skill,mastered:boolean,level:number) {
  if (key==='E') return 0
  const skill=skills[job][key]
  const cut=job===1?starPower(level).cooldown:job===2 && (key==='B'||key==='C')?gracePower(level).cooldown:0
  return (mastered ? skill.masteredCd : skill.cd)-cut
}
function missileText(mastered:boolean,level=1,path?:SpellPath) {
  const star=starPower(level,path)
  return '发射 '+(3+star.bolts)+' 枚飞弹，每枚造成 '+(mastered?star.masteredBolt:star.bolt)+'% 法攻伤害。'
}
export function skillText(g:Run,key:Skill,mastered=g.learned[key]===2) {
  if (g.job===1 && key==='A') return missileText(mastered,g.passiveLevel,g.spellPaths?.[g.preset])
  return skills[g.job!][key][mastered?'upgraded':'info']
}
export const skills = [
  define([
    ['双重斩','双刀连斩，快速积攒连击。',m=>'每把刀斩 2 次，每段 '+(m?44:38)+'% 物攻。',[4,3]],
    ['疾风步','短时间内提升攻速。',m=>'速度 +'+(m?40:30)+'%，持续自身 5 次行动。',7],
    ['连环剑','双刀连续挥砍。',m=>'每把刀斩 3 次，每段 '+(m?35:30)+'% 物攻。',5],
    ['破甲斩','命中后削弱敌人的防御。',m=>'每把刀造成 '+(m?65:55)+'% 物攻伤害。命中后敌方防御 −'+(m?32:25)+'%，持续敌方 3 次行动。',6],
    ['终焉连斩','连击攒满后发动连续斩击。',m=>'消耗 24 连击，连斩 12 段，每段 '+(m?56:48)+'% 物攻。',2],
    ['截断','出刀打断蓄力。',m=>'敌人蓄力时，每把刀造成 '+(m?60:45)+'% 物攻伤害，命中打断。',6],
  ],[
    ['居合斩','蓄力穿甲。',m=>'蓄力 1 个行动间隔，造成 '+(m?390:320)+'% 物攻伤害，穿透 +30 个百分点。',5],
    ['残影步','闪身后补刀。',m=>'闪避率提高 '+(m?35:25)+' 个百分点，持续 3 次行动。闪过正面攻击后追斩，造成 80% 物攻伤害。',7],
    ['拔刀术','趁敌人血量充足时突袭。',m=>'造成 '+(m?195:165)+'% 物攻伤害，敌方生命高于 70% 时伤害提高 60%。',5],
    ['风切','三连击后加速。',m=>'攻击 3 次，每段 '+(m?50:42)+'% 物攻伤害。命中后下次行动等待时间缩短 25%。',3],
    ['瞬狱斩','消耗少量连击快攻。',m=>'消耗 8 连击，连斩 5 次，每段 '+(m?51:42)+'% 物攻伤害。',2],
    ['燕返','闪避后反击。',m=>'闪避后出手，获得 4 连击并造成 '+(m?230:185)+'% 物攻伤害。',3],
  ]),
  define([
    ['魔法飞弹','瞬发多枚飞弹。',missileText,3],
    ['陨石术','蓄力召唤陨石，重创敌人。',m=>'蓄力 1 个行动间隔，造成 '+(m?415:350)+'% 法攻伤害。',6],
    ['魔力增幅','提升法攻。',m=>'法攻 +'+(m?40:30)+'%，持续自身 3 次行动。',7],
    ['疾速咏唱','加快行动和蓄力。',m=>'行动间隔缩短 '+(m?40:30)+'%，持续 3 次行动。',7],
    ['双重施法','消耗魔力，重施最近的飞弹或陨石。',m=>'消耗 3 魔力，重施最近的飞弹或陨石'+(m?'，伤害 +20%':'')+'。',4],
    ['法术反制','打断敌人的法术蓄力。',m=>'敌人蓄力施法时，造成 '+(m?140:100)+'% 法攻伤害，命中打断。',6],
    ['魔力护盾','展开护盾吸收伤害。',m=>'获得 '+(m?130:100)+'% 法攻的护盾。放在首格可抢先施放。',0],
  ],[
    ['奥术脉冲','快速补充魔力。',m=>'造成 '+(m?150:120)+'% 法攻伤害，额外获得 1 魔力。',4],
    ['星界壁垒','持续补盾。',m=>'获得 '+(m?115:90)+'% 法攻的护盾，随后 3 次行动各补充 20% 法攻的护盾。',6],
    ['魔力引爆','消耗护盾引爆。',m=>'消耗当前护盾的一半，造成 '+(m?155:125)+'% 法攻加消耗盾量 160% 的伤害。',4],
    ['折光术','无盾补盾，有盾折射。',m=>'造成 '+(m?145:120)+'% 法攻伤害。无盾时获得 '+(m?80:60)+'% 法攻的护盾，有盾时改为追加 '+(m?95:75)+'% 法攻伤害。',4],
    ['奥术倾泻','满魔力发射弹幕。',m=>'消耗 5 魔力，发射 8 枚飞弹，每枚 '+(m?55:45)+'% 法攻伤害。',5],
    ['紧急护盾','低血无盾时护身。',m=>'生命低于 50% 且无盾时消耗 2 魔力，获得 '+(m?230:185)+'% 法攻的护盾。',5],
  ]),
  define([
    ['虚弱诅咒','降低敌人的物攻和法攻。',m=>'敌方双攻 −'+(m?35:28)+'%，持续敌方 3 次行动。',3],
    ['治疗术','受伤时恢复生命。',m=>'恢复 '+(m?120:95)+'% 法攻的生命。',3],
    ['神恩祷言','消耗恩典，大量恢复生命。',m=>'消耗全部恩典（至少 3 点），每点回复 '+(m?105:85)+'% 法攻的生命。',6],
    ['晨曦祝福','提高法攻，减免直接伤害。',m=>'法攻 +'+(m?25:20)+'%，受到的直接伤害 −'+(m?20:15)+'%，持续自身 4 次行动。',7],
    ['神罚','消耗恩典降下圣光，恩典越多伤害越高。',m=>'消耗全部恩典（至少 3 点），造成法攻 ×（100%＋每点 '+(m?90:75)+'%）的伤害。',4],
    ['圣光惩戒','以圣光打断蓄力。',m=>'敌人蓄力时，造成 '+(m?115:90)+'% 法攻伤害，命中打断。',6],
  ],[
    ['圣光弹','瞬发神术。',m=>'造成 '+(m?165:135)+'% 法攻伤害。',2],
    ['忏悔','施加神圣灼烧。',m=>'敌方接下来 4 次行动前各承受 '+(m?56:45)+'% 法攻的神圣灼烧。',5],
    ['奉献','以生命换恩典。',m=>'消耗当前生命的 '+(m?5:8)+'%，额外获得 2 恩典。',6],
    ['神圣庇护','护盾强化神术治疗。',m=>'获得 '+(m?135:105)+'% 法攻的护盾。此盾存在时神术治疗提高 30%。',6],
    ['赎罪之光','攻击并治疗。',m=>'生命低于 65% 时消耗 2 恩典，造成 '+(m?185:150)+'% 法攻伤害并回复 '+(m?95:75)+'% 法攻的生命。',4],
    ['天谴','对虚弱目标引爆灼烧。',m=>'敌人处于虚弱时消耗 2 恩典，造成 '+(m?225:180)+'% 法攻伤害，额外结算剩余神圣灼烧。',4],
  ]),
  define([
    ['铁壁防御','大幅提升防御，抵挡猛攻。',m=>'承伤时防御 +'+(m?140:100)+'%，持续敌方 4 次行动。',[5,4]],
    ['守城姿态','提高格挡率，持续恢复生命。',m=>'格挡率 +'+(m?16:12)+' 个百分点。接下来 4 次自身行动各回复生命上限的 '+(m?1.5:1)+'%。',7],
    ['盾击','用盾猛击，防御越高伤害越高。',m=>'造成 80% 物攻＋'+(m?85:60)+'% 防御的伤害。',5],
    ['战吼','受击时获得更多意志。',m=>'每段直接受击额外 +1 意志，持续敌方 '+(m?5:3)+' 次行动。',7],
    ['意志审判','消耗全部意志，挥剑重击。',m=>'消耗全部意志（至少 4 点），造成 100% 物攻＋每点意志 '+(m?judgmentDefense.mastered:judgmentDefense.base)+'% 防御的伤害。',2],
    ['绝对防御','预判蓄力，挡住下一击。',m=>'敌人蓄力时，下一段直接命中必定格挡'+(m?'，格挡时额外 +1 意志':'')+'。',5],
  ],[
    ['盾墙','用防御撑起盾墙。',m=>'获得 '+(m?225:180)+'% 防御的护盾。',5],
    ['重盾冲锋','举盾冲撞敌人。',m=>'造成 80% 物攻加 '+(m?185:150)+'% 防御的伤害。',5],
    ['挑衅','诱敌出手，强化反击。',m=>'敌方接下来 3 次行动速度 +25%，期间自身格挡 +'+(m?28:20)+' 个百分点，防御反击伤害 +60%。',7],
    ['骑士誓约','积攒意志，减免伤害。',m=>'获得 2 意志，受到的直接伤害降低 '+(m?25:18)+'%，持续 3 次行动。',6],
    ['盾牌猛击','格挡后以盾反击。',m=>'格挡后消耗 2 意志，造成 '+(m?230:185)+'% 防御的伤害。',3],
    ['不屈','危急时以意志护身。',m=>'生命低于 35% 时消耗 3 意志，获得生命上限 '+(m?40:32)+'% 的护盾。',0],
  ]),
]
