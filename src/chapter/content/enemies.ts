import type { Stats } from '../model'
import { scenes, sites, siteKey, type Site } from './tower'

/** 面板与技能组按原型复用，强化实例固定在相应楼层。 */
function enemy(art:string, species:string, max:number, atk:number, mag:number, def:number, speed:number,
  crit:number, block:number, dodge:number, pen:number, gold:number, rotation:string, traits:string, hidden='') {
  const stats: Stats = { max,atk,mag,def,speed,crit,block,dodge,pen,critDmg:150 }
  return { art, species, stats, gold, rotation, traits, hidden }
}
// 王铠三个阶段共用同一条生命，转阶段只换招式与属性。
const throneHealth=4900
export const throneThresholds=[.7,.3] as const
export const throneForms=['throne','shattered','last'] as const
export const throneWatch={ name:'守望', supportRate:.5, power:[1,2,4] as const }

/** 守望只放大本阶段原有的四项属性，直接跨阶段、读档或重试均取同一套面板。 */
function royalEnemy(phase:0|1|2, atk:number, mag:number, def:number, speed:number,
  crit:number, block:number, pen:number, rotation:string, traits:string, hidden='') {
  const scale=throneWatch.power[phase]
  return enemy('king','甲胄造物',throneHealth,atk*scale,mag*scale,def*scale,speed*scale,
    crit,block,0,pen,100,rotation,traits,hidden)
}

export const foes = {
  moss: enemy('slime','软泥',95,24,0,5,75,0,0,0,0,4,'A','只会普通攻击，不能暴击。'),
  bat: enemy('bat','野兽',75,20,0,3,125,0,0,5,0,4,'A','行动很快，偶尔会闪避。'),
  bone: enemy('soldier','不死',165,40,0,18,90,3,10,0,0,10,'A','格挡时抵消一半伤害。'),
  dog: enemy('hound','野兽',145,38,0,12,110,5,0,0,0,10,'DA','双咬 · 两段各 60% 物攻。'),
  copper: enemy('hound','野兽',240,58,0,22,110,5,0,0,0,10,'DA','双咬 · 两段各 60% 物攻。双犬同时在场时发动地图夹击。'),
  silver: enemy('hound','野兽',285,65,0,25,115,5,0,0,0,10,'DA','双咬 · 两段各 60% 物攻。银项圈没有铜链。'),
  fire: enemy('flame','元素',175,10,48,15,85,3,0,0,10,10,'FA','火花会附加两次灼烧，每次 15% 法攻。'),
  blueFire: enemy('flame','元素',260,10,65,28,90,3,0,0,10,10,'FA','蓝芯 · 火花命中后灼烧两次，每次 15% 法攻。'),
  whiteFire: enemy('flame','元素',305,10,75,31,95,5,0,0,12,10,'FA','白芯 · 火花命中后灼烧两次，每次 15% 法攻。'),
  bow: enemy('archer','不死',150,45,0,10,100,5,0,0,0,10,'A','射线内每走一格损失 18 生命，击败后解除。'),
  libraryBow: enemy('archer','不死',235,58,0,20,105,5,0,0,0,10,'A','射线向西，直到墙边。每格 18 生命。'),
  ruinBow: enemy('archer','不死',270,65,0,23,110,8,0,0,0,10,'A','向南警戒三格，每格 18 生命。'),
  guard: enemy('guard','甲胄造物',280,53,0,42,75,3,20,0,0,16,'WA','重甲 · 撞盾造成 105% 物攻伤害。'),
  goldGuard: enemy('guard','甲胄造物',395,72,0,50,80,5,20,0,0,16,'WA','金边盾 · 撞盾造成 105% 物攻伤害。留意周围的军旗。'),
  scarGuard: enemy('guard','甲胄造物',420,77,0,52,85,5,20,0,0,16,'WA','裂纹盾 · 撞盾造成 105% 物攻伤害。'),
  golem: enemy('golem','机械',310,58,0,30,65,0,0,0,0,16,'GA','蓄力锤 · 蓄力一回合，造成 230% 物攻伤害。'),
  steelGolem: enemy('golem','机械',365,69,0,36,70,0,0,0,0,16,'GA','蓄力锤 · 蓄力一回合，造成 230% 物攻伤害。'),
  banner: enemy('flag','魔族',245,48,25,25,95,3,5,0,0,16,'YA','横扫 · 115% 物攻。旗帜提高周围两格内其他怪物的攻防 10%。'),
  royalBanner: enemy('flag','魔族',330,64,35,35,95,3,5,0,0,16,'YA','横扫 · 115% 物攻。附近重甲卫兵的攻防提高 10%。'),
  zero: enemy('guard','机械',1800,145,0,85,85,5,20,0,0,40,'WA','重甲、撞盾与格挡反击。它的胸口刻着老国王的徽记。','过载 · 低于 30% 生命后发动一次 175% 物攻。'),
  captain: enemy('soldier','不死',670,90,0,42,80,5,15,0,0,40,'TXA','防御姿态、重斩、格挡反击。低于 30% 后会获得一次生命上限 18% 的盾。'),
  sniper: enemy('archer','不死',710,100,0,27,103,8,5,0,0,40,'AM','地图每格 24 生命。蓄力射击 · 220% 物攻。独立于普通岗亭。'),
  core: enemy('core','机械',770,12,86,40,78,5,0,0,10,40,'ALA','过载放电 · 蓄力法术，造成 235% 法攻伤害。'),
  herald: enemy('guard','甲胄造物',1190,124,0,68,85,5,30,0,0,40,'WA','撞盾、格挡反击。自身前两次行动结束前减伤 10%。'),
  echo: enemy('echo','幻影',1160,119,0,34,118,16,5,0,0,40,'DA','双斩 · 两段各 60% 物攻，暴击率较高。','回光 · 生命不高于 30% 时发动一次 180% 物攻斩击。'),
  throne: royalEnemy(0,119,42,70,80,5,25,0,'WAX','重甲、撞盾与重斩。你的常规格挡率减半。守望 · 你的战中治疗、吸血和新获得的护盾减半。王铠每次转阶段，物攻、法攻、防御和速度的倍率翻倍。','最后的命令 · 蓄力释放 380% 法攻，可打断。'),
  shattered: royalEnemy(1,133,56,40,105,10,10,0,'DA','铠甲破碎 · 双斩每段 75% 物攻。'),
  last: royalEnemy(2,168,84,25,100,15,0,15,'UA','最后的命令 · 盔甲下传出一道熟悉的声音。'),
}
export type FoeId = keyof typeof foes
export const foeMap: Record<string,FoeId> = {
  'f2.a':'moss', 'f2.m':'moss', 'f2.b':'bat', 'f2.s':'bone',
  'f3.p':'bone','f3.q':'bone','f3.b':'bat','f3.f':'fire','f3.g':'golem','secret.B':'zero',
  'f4.b':'bat','f4.s':'bone','f4.r':'bone','f4.f':'fire','f4.z':'captain','f4.a':'guard',
  'f5.s':'bone','f5.A':'bow','f5.B':'bow','f5.d':'dog','f5.F':'banner','f5.W':'guard','f5.X':'sniper',
  'f6.m':'moss','f6.n':'moss',
  'f7.d':'copper','f7.e':'copper','f7.f':'blueFire','f7.g':'steelGolem','f7.F':'core',
  'f8.d':'silver','f8.e':'silver','f8.W':'goldGuard','f8.m':'moss','f8.A':'libraryBow','f8.F':'royalBanner','f8.H':'herald',
  'f9.A':'ruinBow','f9.f':'whiteFire','f9.r':'whiteFire','f9.W':'scarGuard','f9.H':'echo','f10.B':'throne',
}
// 各层分别配置杂兵、先锋和守将的生命、主攻、防御。不会根据玩家面板变强。
type Profile = [hp:number, power:number, def:number]
const formations: Record<number, [Profile,Profile,Profile]>={
  2:[[120,34, 8], [280, 78,19], [440, 81,22]],
  3:[[145,40,11], [355, 85,24], [540, 89,26]],
  4:[[170,48,15], [500, 90,28], [610, 95,30]],
  5:[[205,54,18], [550,103,31], [680,109,35]],
  6:[[240,60,21], [670,115,33], [775,122,38]],
  7:[[280,69,25], [760,126,36], [970,139,42]],
  8:[[320,76,28], [850,139,40], [1110,152,45]],
  9:[[355,83,31], [950,150,43], [1250,165,48]],
}

/** 固定驻军保留物种招式，兵种决定节奏和数值。原有地图物件的编号和掉落独立。 */
function deploy(o:Site) {
  const id=siteKey(o)
  if (o.reinforcement) foeMap[id]=o.reinforcement
  const base=foes[foeMap[id]]
  const [line,sentry,chief]=formations[scenes[o.scene].floor]
  const [hp,power,def]=o.role==='chief'?chief:o.role==='sentry'?sentry:line
  const stats={...base.stats}
  const light=o.reinforcement==='moss'||o.reinforcement==='bat'
  const heavy=o.reinforcement==='guard'||o.reinforcement==='golem'
  const weak=o.light||light
  stats.max=Math.round(hp*(weak ? .78 : heavy && !o.role ? 1.24 : 1))
  stats.def=def
  const strength=Math.round(power*(weak || o.reinforcement==='dog' ? .85 : 1))
  if (stats.mag>stats.atk) stats.mag=strength
  else stats.atk=strength
  const gold=!o.reinforcement?base.gold:o.role==='chief'?18:o.role==='sentry'?7:weak?2:4
  const traits=base.traits+(o.role==='sentry'||o.role==='chief'?' 破阵 · 常规格挡率减半，必定格挡仍有效。':'')
  return {...base,stats,gold,traits}
}
const stationed:Record<string,typeof foes[FoeId]>={}
for (const o of Object.values(sites)) {
  if (o.reinforcement || o.role==='chief') stationed[siteKey(o)]=deploy(o)
}
export const foeOf = (o:Site) => stationed[siteKey(o)] ?? foes[foeMap[siteKey(o)]]

/** 以敌人驻扎时的固定面板计历练。首领各阶段共用一次奖励，军旗和临时状态不改变收益。 */
export function experienceFor(o:Site) {
  if (o.kind==='boss') return 60
  const base=Math.ceil(foeOf(o).stats.max/50)
  if (o.role==='chief' || o.kind==='elite') return base+10
  if (o.role==='sentry') return base+3
  return o.kind==='hard'?base+1:base
}
export const phases = ['王城守卫','铠甲破碎','最后的命令']
export const attackName:Record<string,string> = {
  A:'普通攻击', W:'撞盾', X:'重斩', D:'双咬', F:'火花', Y:'横扫', G:'蓄力锤', L:'过载放电',
  M:'蓄力射击', U:'最后的命令', V:'回光', Z:'过载', T:'防御姿态', C:'不屈',
}
