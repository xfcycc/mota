import { sample, streamSeed, type Job, type Run } from './model'
import { scenes } from './content/tower'

type Grade='普通'|'稀有'|'史诗'
function relic(grade:Grade, name:string, icon:string, style:string, effect:string, job?:Job) {
  return {grade,name,icon,style,effect,job}
}

const originalRelics={
  twinFlame:relic('史诗','双生剑穗','relic.twinFlame','连击爆发','每段原招命中多积 1 连击。终焉连斩和追加攻击不积连击。',0),
  loneBlade:relic('史诗','独行刀鞘','relic.loneBlade','单刀追击','卸下一把武器，只留单刀。普攻或技能命中后追加一刀，造成 180% 物攻伤害。每招一次。',0),
  comet:relic('史诗','彗星熔炉','relic.comet','蓄力护身','每次开始蓄力就获得 150% 法攻的护盾，双重施法的蓄力也能触发。',1),
  prism:relic('史诗','折光棱镜','relic.prism','飞弹连发','飞弹每累计命中 3 枚，获得 1 魔力并追加一次 100% 法攻的星火。重施也计数。',1),
  chalice:relic('史诗','倒悬圣杯','relic.chalice','治疗反攻','治疗术和神恩祷言每实际恢复 1 点生命，就向敌人打出 2 点基础伤害。',2),
  hymn:relic('稀有','双声诗篇','relic.hymn','恩典循环','每次施放不消耗恩典的神术时多积 1 恩典。神罚和神恩祷言仍正常消耗。',2),
  oath:relic('稀有','不落城门','relic.oath','格挡反击','施放铁壁防御或守城姿态后，接下来两段直接命中必定格挡并按骑士规则反击。',3),
  drum:relic('史诗','守城战鼓','relic.drum','审判连发','意志审判结算后返还 3 点意志，并清除本次审判的冷却。',3),
  ember:relic('史诗','不灭余火','relic.ember','连续作战','胜利时剩余的职业资源全部带入下一战。战败或僵持时恢复至战前存量。'),
  pendulum:relic('史诗','逆行钟摆','relic.pendulum','辅助抢攻','每场前两次用正常行动施放非伤害主动技能后，立即追加一次行动。蓄力不计。'),
  blank:relic('史诗','无字剑谱','relic.blank','普攻循环','至少留空两个主动位时，普攻命中后追加一次双攻较高值 150% 的攻击，并使主动技能冷却各缩短 1 次行动。'),
  thorns:relic('史诗','荆棘王冠','relic.thorns','护盾反伤','开场获得生命上限 8% 的护盾。每次护盾吸收伤害，就以吸收量的 2 倍反击。'),
  fangs:relic('稀有','龙牙项坠','relic.fangs','多段护体','普攻和技能每累计命中 4 段，获得双攻较高值 65% 的护盾。追加、反击和伙伴不计。'),
  dice:relic('史诗','孤注之戒','relic.dice','残血搏命','出招时生命不高于 45%，普攻与伤害技能命中后再打一次该招全部命中段的基础伤害。'),
  purse:relic('稀有','金羽钱袋','relic.purse','存金齐射','每场首次普攻或技能命中后，每持有 80 金币就射出一枚金羽，各造成双攻较高值 80% 的伤害。最多 4 枚，不花钱。'),
  tide:relic('稀有','潮汐印记','relic.tide','资源转盾','每次消耗职业资源，立即获得生命上限 18% 的护盾。'),
  keyring:relic('稀有','守库人钥环','relic.keyring','留钥守阵','每把未用的黄钥匙提供生命上限 8% 的开场护盾，最多计算 4 把。'),
  mirror:relic('史诗','回声镜','relic.mirror','起手连招','每场首个命中敌人或恢复生命的主动技能立即清除冷却。下一次主动出招优先再用此招。'),
  wolf:relic('稀有','狼群号角','relic.wolf','伙伴协击','普攻或技能命中后，幻狼协击一次，造成双攻较高值 50% 的伤害。携带伙伴时提高至 90%。'),
}

export const relics={
  ...originalRelics,
  whetstone:relic('稀有','细纹砥石','relic.whetstone','追击','趁胜追击的每一刀伤害提高 50%。',0),
  crescent:relic('稀有','弦月佩','relic.crescent','连击','终焉连斩消耗连击后，立即返还 8 点。',0),
  spark:relic('普通','启明星','relic.spark','起手','每场开局额外获得 1 魔力，最多存到 5 点。',1),
  hourglass:relic('稀有','星砂漏斗','relic.hourglass','蓄力','有护盾时开始蓄力，陨石的蓄力等待再缩短 40%。',1),
  chime:relic('普通','晨祷铃','relic.chime','恩典','每场首次靠恩典回春恢复生命时，额外获得 2 恩典。',2),
  candle:relic('稀有','守夜烛','relic.candle','虚弱','对处于虚弱诅咒中的敌人造成的伤害提高 25%。',2),
  pennant:relic('普通','前哨旗','relic.pennant','起手','每场开局额外获得 2 意志，最多存到 5 点。',3),
  buckle:relic('稀有','白银盾扣','relic.buckle','格挡','每次格挡恢复生命上限的 1.5%。',3),

  fury:relic('普通','赤隼之羽','relic.fury','残血加速','生命越低，攻速越快。每损失 10% 生命，攻速提高 6%，回血后同步回落。'),
  ration:relic('普通','行军干粮','relic.ration','续航','每次战斗胜利后恢复 12 点生命。'),
  padding:relic('普通','软皮护肩','relic.padding','防护','每场首次会造成伤害的直接命中，伤害降低 35%。'),
  boots:relic('普通','轻羽靴','relic.boots','先手','开局前两次正常行动的等待时间各缩短 20%。'),
  hunter:relic('普通','破阵箭头','relic.hunter','先攻','敌人生命高于 80% 时，造成的伤害提高 16%。'),
  execution:relic('普通','斩铁残片','relic.execution','收尾','敌人生命不高于 30% 时，造成的伤害提高 24%。'),
  ward:relic('稀有','琉璃盾徽','relic.ward','持盾','自己拥有护盾时，造成的伤害提高 20%。'),
  bandage:relic('普通','药草绷带','relic.bandage','持久战','每逢自己的第 4、8、12…次正常行动，恢复生命上限的 3%。'),
  remedy:relic('普通','药师木匣','relic.remedy','补给','背包中的恢复药剂和食物多恢复 25% 生命。'),
  lifeline:relic('普通','护心石','relic.lifeline','保命','每场首次受伤后生命不高于 30% 且存活时，获得生命上限 12% 的护盾。'),
  focus:relic('稀有','鹰眼镜片','relic.focus','暴击','每场普攻或技能首次命中的一段必定暴击。'),
  spike:relic('稀有','刺盾铆钉','relic.spike','格挡','每场敌方主动攻击首次命中的一段必定格挡。每次格挡主动攻击，按自身防御的 80% 追加反击。'),
  leech:relic('普通','夜蝠尖牙','relic.leech','吸血','普攻和技能附带 4% 吸血。与职业吸血共享每战生命上限 10% 的额度。'),
}
export type RelicId=keyof typeof relics
export const relicIds=Object.keys(relics) as RelicId[]
export const hasRelic=(g:Run,id:RelicId)=>g.relics.includes(id)

/** 连续按当前缺血比例结算。开场、行动条重算和界面展示共用同一个倍率。 */
export function furyBonus(hp:number,max:number) {
  return Math.max(0,max-hp)/max*.6
}

export const furyText=(hp:number,max:number)=>'攻速 +'+Math.round(furyBonus(hp,max)*1000)/10+'%'

/** 首件随拜师解锁。以到访过的最高楼层计算总次数，回访、飞行和重试不重复发放。 */
export function relicLimit(g:Run) {
  if (g.job===null) return 0
  return 1+Math.floor(Math.max(...g.visited.map(k=>scenes[k].floor))/10)
}

/** 优先给本职一格、普通通用一格，余下一格从未展示的通用遗物中抽取。 */
export function relicChoices(g:Run):RelicId[] {
  if (g.relics.length>=relicLimit(g)) return []
  const original=g.legacyPool?.round===g.relics.length
  const random=[streamSeed(g.seed,(original?'relic-v1/':'relic-v2/')+g.job+'/'+g.relics.length)]
  const available=relicIds.filter(id=>!hasRelic(g,id) && (!original || Object.hasOwn(originalRelics,id)))
  const special=available.filter(id=>relics[id].job===g.job)
  const common=available.filter(id=>relics[id].job===undefined)
  const take=(pool:RelicId[])=>pool.splice(Math.floor(sample(random)*pool.length),1)[0]
  const first=take(special.length?special:common)
  const next=()=>take(common.length?common:special)
  const plain=common.filter(id=>relics[id].grade==='普通')
  if (!plain.length) return [first,next(),next()]
  const second=take(plain)
  common.splice(common.indexOf(second),1)
  return [first,second,next()]
}
