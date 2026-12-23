import type { Job, Skill, Preset, SpellPath, Stats } from '../model'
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
    invitation: '一个人走在前面我倒是挺习惯的。有人肯把背后交给我……老实说，我还挺高兴的。要组队吗？',
    answer: '组队吧，桐人！',
    motto: '等我一下，刚才想到个连法。……好，试过了。你站我左边，那个角度看得清。',
    gift: '我先说好，选完另外两件就收起来了。别问我怎么知道的。',
    trait: '双持普攻两段（各 55% 物攻），刀技段数翻倍，两把武器特效独立。每段命中积 1 连击，上限 24。每积 1 点，本场攻速提升 2%，最多 20%。整招后每持有 8 点追击一刀（45% 物攻）。终结和追加不积连击。',
    passive: '双刀流奥义', cap:24, finisherCost:24,
    base: base(700,40,20,26,105,8,5,3,0), task: '双刃的距离', clue: '3F 守城碑的双刃刻痕', relic: '成对的剑穗',
    levelGain: { max:16, atk:2 },
    layouts: ['ACBDXY','ACD-XY','BDACYX'],
  },
  {
    title: '魔法师', style: '蓄力爆发', mentor: '伊蕾娜', epithet: '灰之魔女', resource: '魔力',
    invitation: '我旅行时有个习惯，喜欢把有趣的相遇写进日记。如果您愿意，今天这一页可以从「我收了一个徒弟」开始。',
    answer: '请把我的名字也写上。',
    motto: '来，坐这里。要是今天又出了什么有趣的事，我保证在游记里替你用个假名。',
    gift: '三件任选其一。那只纸袋请放下，里面是我排了半小时才买到的面包。',
    trait: '每次完成法术积 1 魔力，上限 5。陨石落地才计数，双重施法不回魔。普攻仅取 45% 法攻，不积魔力。2 级起可为每套编排选择飞弹或陨石专精。',
    passive: '星辉共鸣', cap:5, finisherCost:3,
    base: base(520,25,58,14,95,5,3,0,5), task: '施法者的耐心', clue: '4F 货梯旁的残缺法阵', relic: '法阵校准页',
    levelGain: { max:24, mag:2 },
    layouts: ['EBCAXY','EADCXY','ECBDYX'],
  },
  {
    title: '牧师', style: '虚弱与复苏', mentor: '阿库娅', epithet: '水之女神', resource: '恩典',
    invitation: '你真的选我？等一下，我得让那三个家伙知道，是你自己选的！……咳。手给我。本女神保证，哪怕你摔进塔底，我也会把你捞回来。',
    answer: '那就拜托女神大人啦！',
    motto: '欢迎回来，我可爱的徒弟！先把手伸过来。刚才摔了一跤吧？哼哼，女神一眼就看出来啦。',
    gift: '随便挑！我可是很大方的。……等一下，贝蒂，这三件不用我自己付钱吧？',
    trait: '每次施放神术技能积 1 恩典，上限 5，消耗技先扣再积。普攻和受击回血不积恩典。直接受伤存活时恢复法攻 8% 的生命。神术对不死族增伤 20%。',
    passive: '神圣恩典', cap:5, finisherCost:3,
    base: base(650,32,38,24,100,5,2,3,0), task: '以光为盾', clue: '5F 箭阵前的临时救护站', relic: '避难箱祷文',
    levelGain: { max:16, mag:2 },
    layouts: ['ABDCXY','DAB-XY','BCADYX'],
  },
  {
    title: '骑士', style: '格挡反击', mentor: '阿尔托莉雅', epithet: '骑士王 · Saber', resource: '意志',
    invitation: '请把剑平放在我的剑上。现在不必发什么宏大的誓言。只要告诉我，当身后有人需要你时，你会怎么做？',
    answer: '我会上前一步。',
    motto: '我很高兴你又来了。今天由我陪你练。请尽管出手，桌上的茶我已经移远了。',
    gift: '选一件你愿意长久携带的吧。哪怕日后有了更好的装备，你也会记得第一次选择的理由。',
    trait: '只有直接受击才积意志，每段 1 点，上限 5。格挡或护盾吸收也算。格挡完全免伤，每挡住一段原招就还击一次（25% 物攻＋30% 防御）。',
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
  meteor:path==='meteor'?(lv-1)*12:0,
})
export const gracePower=(lv:number)=>({ heal:lv===maxPassive?55:10*lv, strength:10*lv, cooldown:lv===maxPassive?1:0 })
export const guardPower=(lv:number)=>({ health:5+5*lv, defense:15+5*lv, block:[5,12,25,39][lv-1], drain:lv===maxPassive?60:0 })
export const judgmentDefense={ base:65, mastered:110 }
export function passiveText(job:Job, lv:number, path?:SpellPath) {
  const full=lv===maxPassive
  if (job===0) {
    const d=dualPower(lv)
    return '每把武器属性取 '+d.weapon+'%，速度 +'+d.speed+'%。'+(full?'原招吸血 8%，每战最多恢复生命上限的 10%。':'')
  }
  if (job===1) {
    const m=starPower(lv,path)
    return '法术伤害、护盾量和增益强度 +'+m.effect+'%，蓄力时间 −'+m.haste+'%。'
      +(m.cooldown?'法术冷却 −'+m.cooldown+' 次行动。':'')
      +(m.bolts?'飞弹 +'+m.bolts+' 枚，共 '+(3+m.bolts)+' 枚。':m.meteor?'陨石伤害额外 +'+m.meteor+'%。':'')
  }
  if (job===2) {
    const h=gracePower(lv)
    return '治疗量 +'+h.heal+'%，祝福和虚弱效果 +'+h.strength+'%。'+(full?'治疗术和神恩祷言冷却各减 1 次行动。':'')
  }
  const k=guardPower(lv)
  return '生命上限 +'+k.health+'%，防御 +'+k.defense+'%，格挡率 +'+k.block+' 个百分点。'+(full?'反击吸血 '+k.drain+'%，每战最多恢复生命上限的 10%。':'')
}
export const skillKeys: Skill[] = ['A','B','C','D','X','Y','E']
export const initialSkills=(job:Job):Skill[]=>job===1?['E','A','B','X']:['A','B','X']
export const presetNames = ['常用','速攻','攻坚']
export const mentorKeys = ['hall.A','hall.B','hall.C','hall.D']
export const isSkill = (v: unknown): v is Skill => skillKeys.includes(v as Skill)
export const isActive = (k: Skill) => k!=='X' && k!=='Y'
export function defaultPreset(job: Job, index: number): Preset {
  return [...jobs[job].layouts[index]].map(k => isSkill(k) ? k : null)
}

export const rhythm = '开战时技能全部就绪。条件技优先，主动技按顺序轮流释放。跳过冷却中或资源不足的招式，无招可用时普攻。'
export interface SkillInfo {
  name: string
  info: string
  upgraded: string
  cd: number
  masteredCd: number
}
type Spec = [name:string, info:string, upgraded:string, cooldown:number|[number,number]]
function define(rows: Spec[]): Record<Skill, SkillInfo> {
  return Object.fromEntries(rows.map(([name, info, upgraded, cooldown], i) => {
    const [cd,masteredCd]=typeof cooldown==='number'?[cooldown,cooldown]:cooldown
    if (masteredCd!==cd) upgraded+='冷却减少 '+(cd-masteredCd)+' 次行动。'
    return [skillKeys[i],{name,info,upgraded,cd,masteredCd}]
  })) as Record<Skill, SkillInfo>
}
export function skillCooldown(job:Job,key:Skill,mastered:boolean,level:number) {
  if (key==='E') return 0
  const skill=skills[job][key]
  const cut=job===1?starPower(level).cooldown:job===2 && (key==='B'||key==='C')?gracePower(level).cooldown:0
  return (mastered ? skill.masteredCd : skill.cd)-cut
}
export const skills = [
  define([
    ['双重斩','每把刀连斩两次，双持共 4 段，每段 38% 物攻。','每段 44% 物攻。',[4,3]],
    ['疾风步','速度提高 30%，持续自身 5 次行动。','速度提高 40%。',7],
    ['连环剑','每把刀连斩三次，双持共 6 段，每段 30% 物攻。','每段 35% 物攻。',5],
    ['破甲斩','每把刀造成 55% 物攻，命中降防 25%，持续敌方 3 次行动。','每段 65% 物攻，降防 32%。',6],
    ['终焉连斩','满 24 连击时全部消耗，连斩 12 段，每段 48% 物攻。','每段 56% 物攻。',2],
    ['截断','敌人蓄力时，每把刀造成 45% 物攻，命中打断。','每段 60% 物攻。',6],
  ]),
  define([
    ['魔法飞弹','基础瞬发 3 枚飞弹，每枚 46% 法攻，分别判定命中、暴击与格挡。','每枚提高至 54% 法攻。',3],
    ['陨石术','蓄力一个行动间隔后造成 350% 法攻伤害。缩短蓄力仍需一次释放行动。','提高至 415%。',6],
    ['魔力增幅','法攻提高 30%，持续自身 3 次行动。','法攻提高 40%。',7],
    ['疾速咏唱','接下来 3 次行动等待缩短 30%，包括蓄力等待。','等待缩短 40%。',7],
    ['双重施法','消耗 3 魔力，重施最近的飞弹或陨石，不占用原招冷却。陨石必须重新蓄力。','重施伤害提高 20%。',4],
    ['法术反制','敌人进行法术蓄力时，造成 100% 法攻伤害，命中打断。','提高至 140%。',6],
    ['魔力护盾','获得法攻 100% 的护盾。放在主动首格时开场先施放，移出编排则不生效。','护盾提高至 130% 法攻。',0],
  ]),
  define([
    ['虚弱诅咒','敌方双攻降低 28%，持续敌方 3 次行动。','降幅提高至 35%。',3],
    ['治疗术','生命未满时施放，恢复法攻 95% 的生命。','治疗提高至 120%。',3],
    ['神恩祷言','生命未满时消耗全部恩典（至少 3 点），每点恢复法攻 85% 的生命。卸下神罚可优先留给治疗。','每点治疗提高至 105%。',6],
    ['晨曦祝福','自身法攻提高 20%，直接受伤降低 15%，持续自身 4 次行动。','法攻提高 25%，减伤提高至 20%。',7],
    ['神罚','有 3 点恩典时消耗全部，造成法攻 ×（100%＋每点 75%）的伤害。','每点提高至 90%。',4],
    ['圣光惩戒','敌人蓄力时，造成 90% 法攻的伤害，命中打断。','提高至 115%。',6],
  ]),
  define([
    ['铁壁防御','接下来 4 次敌方行动期间，承伤时防御提高 100%。','承伤时防御提高 140%。',[5,4]],
    ['守城姿态','格挡率提高 12 个百分点，接下来 4 次自身行动开始时各恢复生命上限的 1%。','格挡提高 16 个百分点，每次恢复 1.5%。',7],
    ['盾击','造成 80% 物攻＋60% 防御的伤害。','防御系数提高至 85%。',5],
    ['战吼','接下来 3 次敌方行动期间，每段直接受击额外获得 1 意志。','持续 5 次敌方行动。',7],
    ['意志审判','至少 4 意志时消耗全部，造成 100% 物攻＋每点意志 '+judgmentDefense.base+'% 防御的伤害。','每点防御系数提高至 '+judgmentDefense.mastered+'%。',2],
    ['绝对防御','敌人蓄力时，下一段直接命中必定格挡。','格挡时额外获得 1 意志。',5],
  ]),
]
export const pets = {
  stone: { name: '小石甲', effect: '石壳守护 · 每场开战获得生命上限 4% 的护盾。' },
  lamp: { name: '豆灯', effect: '萤火追击 · 主动伤害技能命中后追击一次，取较高攻击的 30%，每场最多三次。' },
}
