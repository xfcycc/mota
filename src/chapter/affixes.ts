import { sample, streamSeed, type Run } from './model'
import type { Site } from './content/tower'

export const blightReduction={ elite:30, boss:20 }

const originalAffixes={
  rampart:{name:'壁垒',icon:'affix.rampart',effect:'开场获得生命上限 14% 的护盾。'},
  haste:{name:'突袭',icon:'affix.haste',effect:'第一次行动的等待时间缩短 65%。'},
  frenzy:{name:'狂热',icon:'affix.frenzy',effect:'生命不高于 40% 时，行动间隔缩短 25%。'},
  shell:{name:'层甲',icon:'affix.shell',effect:'同一招从第二段起，每段受到的伤害降低 30%。'},
  hunt:{name:'追猎',icon:'affix.hunt',effect:'第 3、6、9…次行动的直接攻击额外造成 50% 伤害。蓄力也计入行动。'},
  rally:{name:'重整',icon:'affix.rally',effect:'首次降至半血或以下且存活时，立即获得生命上限 12% 的护盾。'},
}
const singleAffixes={
  ...originalAffixes,
  heavy:{name:'重击',icon:'affix.heavy',effect:'第一次主动攻击造成的伤害提高 35%。'},
  plating:{name:'坚甲',icon:'affix.plating',effect:'自身生命高于 70% 时，受到的伤害降低 20%。'},
  wrath:{name:'背水',icon:'affix.wrath',effect:'自身生命不高于 30% 时，主动攻击伤害提高 25%。'},
  executioner:{name:'嗜杀',icon:'affix.executioner',effect:'你的生命不高于 40% 时，受到的直接伤害提高 20%。'},
  breaker:{name:'破盾',icon:'affix.breaker',effect:'你有护盾时，受到的直接伤害提高 25%。'},
  regen:{name:'再生',icon:'affix.regen',effect:'第 3 次和第 6 次行动开始时，各恢复自身生命上限的 5%。'},
  parry:{name:'卸力',icon:'affix.parry',effect:'每次受到暴击时，所受伤害降低 30%。'},
  drain:{name:'汲血',icon:'affix.drain',effect:'直接攻击按你实际损失生命的 25% 回血，每战最多恢复自身生命上限的 10%。'},
  pursuit:{name:'连袭',icon:'affix.pursuit',effect:'每主动攻击两次，追加一击，伤害为当次所用攻击力的 45%。'},
  spikes:{name:'棘刺',icon:'affix.spikes',effect:'你的普攻或技能造成生命伤害时，敌人以较高攻击力的 25% 反击，每招一次。'},
  blight:{name:'凋零',icon:'affix.blight',effect:'精英使你的战中治疗和吸血降低 '+blightReduction.elite+'%，世界首领使其降低 '+blightReduction.boss+'%。'},
  endure:{name:'不屈',icon:'affix.endure',effect:'首次受到致命伤害时保留 1 点生命。后续刀段仍可将其击败。'},
}

const powerful={
  flash:{name:'瞬步',icon:'affix.flash',effect:'第 1 和第 3 次主动攻击结束后，立即再行动一次。蓄力起手不计。'},
  winter:{name:'霜锁',icon:'affix.winter',effect:'你的前 4 次正常行动等待时间延长 35%。'},
  siege:{name:'破军',icon:'affix.siege',effect:'前两次主动攻击增伤 25%，额外无视 70% 防御。'},
  double:{name:'双重打击',icon:'affix.double',effect:'前三次主动攻击各追加一击，造成当次所用攻击力 60% 的伤害。'},
  boulder:{name:'磐石',icon:'affix.boulder',effect:'单段伤害超过敌人生命上限 8% 的部分，只承受 25%。'},
  temper:{name:'百炼',icon:'affix.temper',effect:'每被你的普攻或技能命中一段，之后受到的伤害降低 3%，最高 24%。'},
  reforged:{name:'重铸',icon:'affix.reforged',effect:'开场和首次降至半血或以下且存活时，各获得生命上限 12% 的护盾。'},
  spring:{name:'灵泉',icon:'affix.spring',effect:'第 2、4、6 次行动开始时，各恢复自身生命上限的 8%。'},
  seal:{name:'封魔',icon:'affix.seal',effect:'你的主动技能每次施放后，冷却增加 1 次正常行动。条件技不受影响。'},
  siphon:{name:'噬魂',icon:'affix.siphon',effect:'敌方第 2、4 次行动开始时，各夺走你当前一半职业资源，向上取整。'},
  rebirth:{name:'浴火重生',icon:'affix.rebirth',effect:'首次受到致命伤害时保留 1 点生命，再恢复生命上限的 18%。后续刀段继续结算。'},
  reflect:{name:'镜返',icon:'affix.reflect',effect:'普攻或技能结束后，敌人按本招实际损血的 30% 反击，基础伤害最多为其较高攻击力的 80%。'},
}
export const affixes={
  ...singleAffixes,
  march:{name:'疾行',icon:'affix.march',effect:'每逢偶数次行动结束，下一次行动等待时间缩短 30%。'},
  mire:{name:'泥沼',icon:'affix.mire',effect:'你的前两次正常行动等待时间延长 20%。'},
  tenacity:{name:'坚守',icon:'affix.tenacity',effect:'自身生命不高于 30% 时，受到的伤害降低 20%。'},
  pierce:{name:'穿甲',icon:'affix.pierce',effect:'直接攻击额外无视你的 30% 防御。'},
  ambush:{name:'迎击',icon:'affix.ambush',effect:'每场首次被你的普攻或技能命中后，以自身较高攻击力的 65% 反击。'},
  reprisal:{name:'反震',icon:'affix.reprisal',effect:'受到你的普攻或技能暴击后，以自身较高攻击力的 45% 反击，每招限一次。'},
  ...powerful,
}
export type AffixId=keyof typeof affixes
export const isPowerful=(id:AffixId)=>Object.hasOwn(powerful,id)

// 每组最多取一条，避免同场多次免死、连锁回血或叠加多种行动加速。
const groups:{normal:AffixId[]; strong:AffixId[]}[]=[
  {normal:['haste','frenzy','march','mire'],strong:['flash','winter']},
  {normal:['heavy','hunt','wrath','pursuit'],strong:['siege','double']},
  {normal:['shell','plating','parry','tenacity'],strong:['boulder','temper']},
  {normal:['rampart','rally','regen','drain'],strong:['reforged','spring']},
  {normal:['blight','executioner','breaker','pierce'],strong:['seal','siphon']},
  {normal:['spikes','endure','ambush','reprisal'],strong:['rebirth','reflect']},
]

/** 仅用于升级前到过的区域，保留当时可探查到的那条能力。 */
function oldAffix(g:Run,o:Site) {
  const original=g.legacyPool?.scenes.includes(o.scene)
  const pool=Object.keys(original?originalAffixes:singleAffixes) as AffixId[]
  const seed=streamSeed(g.seed,(original?'affix-v1/':'affix-v2/')+o.id)
  return pool[Math.floor(sample([seed])*pool.length)]
}

/** 仅使用局种子与敌人实例抽组和词条。探查、挑战次数和转阶段均不重抽。 */
export function affixesOf(g:Run,o:Site):AffixId[] {
  if (o.kind!=='elite' && o.kind!=='boss') return []
  const total=o.kind==='boss'?6:3
  const strong=total/3
  const random=[streamSeed(g.seed,'affix-v3/'+o.id)]
  const pool=groups.slice()
  const result:AffixId[]=[]
  if (g.singleAffixScenes.includes(o.scene)) {
    const legacy=oldAffix(g,o)
    result.push(legacy)
    pool.splice(pool.findIndex(group=>group.normal.includes(legacy)),1)
  }
  for (let i=0;result.length<total;i++) {
    const group=pool.splice(Math.floor(sample(random)*pool.length),1)[0]
    const choices=i<strong?group.strong:group.normal
    result.push(choices[Math.floor(sample(random)*choices.length)])
  }
  return result.sort((a,b)=>Number(isPowerful(b))-Number(isPowerful(a)))
}
