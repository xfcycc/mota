import type { Job, Slot, Stats } from '../model'

export const statNames: Record<keyof Stats, string> = {
  max: '生命上限', atk: '物攻', mag: '法攻', def: '防御', speed: '速度',
  crit: '暴击率', critDmg: '暴击伤害', block: '格挡率', dodge: '闪避率', pen: '穿透率',
}
export const statKeys = Object.keys(statNames) as (keyof Stats)[]
export function statText(s: Partial<Stats>) {
  return statKeys.filter(k => s[k]).map(k => statNames[k] + ' +' + s[k] + (statNames[k].includes('率') || k === 'critDmg' ? '%' : '')).join(' · ')
}
export const grades = ['普通','精良','稀有','史诗','传说','神话']
export const prices = [6,18,48,80]
export interface Gear {
  name: string
  slot: Slot
  grade: number
  stats: Partial<Stats>
  effect: string
  icon: string
  job?: Job
}
function item(name: string, slot: Slot, grade: number, stats: Partial<Stats>, icon: string, effect = '', job?: Job): Gear {
  return { name, slot, grade, stats, effect, icon, job }
}
export const gear: Record<string, Gear> = {
  starter0: item('见习者的长剑','主手',0,{ atk:20 },'gear.starter0'),
  twin: item('见习者的短剑','主手',0,{ atk:20 },'gear.twin'),
  starter1: item('榛木法杖','主手',0,{ mag:20 },'gear.starter1'),
  starter2: item('白银祷杖','主手',0,{ mag:20 },'gear.starter2'),
  starter3: item('制式骑士剑','主手',0,{ atk:20 },'gear.starter3'),
  coat: item('冒险者短衣','防具',0,{ def:4 },'gear.coat'),
  steel0: item('精锻制式长剑','主手',1,{ atk:22 },'gear.steel0'),
  steel1: item('精锻制式法杖','主手',1,{ mag:22 },'gear.steel1'),
  steel2: item('精锻制式祷杖','主手',1,{ mag:22 },'gear.steel2'),
  steel3: item('精锻制式骑士剑','主手',1,{ atk:22 },'gear.steel3'),
  hat: item('旧军帽','头部',0,{ max:40 },'gear.hat'),
  boots: item('牛皮短靴','鞋子',0,{ def:2 },'gear.boots'),
  tag: item('褪色的军牌','饰品',0,{ max:40 },'gear.tag'),
  watch: item('旧王的怀表','饰品',3,{ max:80,def:8 },'gear.watch','每场首次释放已精通的主动伤害技能时，该次冷却减少 1。'),
  mail: item('王城链甲','防具',1,{ max:50,def:7 },'gear.mail'),
  plate: item('百夫长的胸甲','防具',2,{ max:60,def:8 },'gear.plate','列阵 · 同一招从第二段起，受到的伤害降低 15%。'),
  march: item('远征军靴','鞋子',1,{ max:30,def:3 },'gear.march'),
  hush: item('无声者的长靴','鞋子',2,{ def:3,dodge:4 },'gear.hush','先行 · 每场首次正常行动的等待时间缩短 15%。'),
  off0: item('残月','主手',2,{ atk:25 },'gear.off0','双刃共鸣 · 首次达到 4 连击，整招后追加 60% 物攻。'),
  off1: item('未读完的魔导书','主手',2,{ mag:27 },'gear.off1','预演 · 魔力护盾的盾量提高 25%。'),
  off2: item('晨曦圣典','主手',2,{ mag:27 },'gear.off2','余辉 · 首次使用治疗术或神恩祷言，治疗量提高 30%。'),
  off3: item('不退之剑','主手',2,{ atk:24,def:4 },'gear.off3','坚守 · 首次防御反击伤害提高 50%。'),
  goggles: item('魔导护目镜','头部',1,{ max:60,def:2 },'gear.goggles'),
  broken: item('魔王的断剑','主手',4,{ atk:29,mag:29 },'gear.broken','王之残响 · 每场首次主动伤害命中后，追加对应攻击的 60%。'),
  ring: item('守望黎明的戒指','饰品',3,{ atk:5,mag:5 },'gear.ring','破晓 · 首次将存活敌人打至 30% 生命或以下，下一次主动伤害技能增伤 40%。'),
  seal0: item('封缄印·疾','法宝',2,{ max:40,atk:5 },'gear.seal0','首次职业追击后，下一次行动等待时间缩短 15%。'),
  seal1: item('封缄印·辉','法宝',2,{ max:40,mag:5 },'gear.seal1','首次蓄力攻击额外获得 15 个百分点穿透。'),
  seal2: item('封缄印·恩','法宝',2,{ max:40,mag:5 },'gear.seal2','首次施放治疗术或神恩祷言额外获得 1 恩典。'),
  seal3: item('封缄印·御','法宝',2,{ max:40,def:5 },'gear.seal3','首次成功格挡额外获得 1 意志。'),
  compass: item('迷路的指北针','饰品',3,{ atk:4,mag:4 },'gear.compass','首次条件技能完成后获得生命上限 6% 的护盾。'),
  lamp: item('熄火灯罩','头部',3,{ def:3,max:60 },'gear.lamp','每场首次受到的法术直接伤害减半。'),
  gavel: item('没有署名的法槌','主手',4,{ atk:27,mag:27 },'gear.gavel','首次打断成功或蓄力释放命中后，额外获得一次行动。'),
  cloak: item('换班披风','防具',4,{ def:9,max:80 },'gear.cloak','首次从半血或更高降至半血以下且存活，招式结束后额外行动一次。'),
  ticket: item('旧站台号码牌','饰品',2,{ max:45 },'gear.ticket','首次受到的物理直接伤害减少 20%。'),
  tracks: item('月台上的脚印','鞋子',3,{ def:4,max:25 },'gear.tracks','每场前两次正常行动等待各缩短 15%。'),
  roundTrip: item('双程车票','饰品',4,{ atk:6,mag:6 },'gear.roundTrip','同一原招至少命中两段后，追加较高攻击的 45%，每场最多三次。'),
  eleventh: item('第十一张车票','法宝',5,{ atk:5,mag:5,def:3 },'gear.eleventh','第四主动格的技能施放完成后，追加一次行动，每战最多 3 次。'),
}

export const loot: Record<string,string> = {
  'f2.H':'hat','f2.C':'boots','f3.G':'tag','secret.G':'watch','f4.F':'mail','f4.C':'plate',
  'f5.t':'march','f5.E':'hush','f7.V':'goggles','f8.S':'broken','ring.R':'ring',
}
export const coins: Record<string,number> = {
  'f2.L':25,'f3.L':15,'f6.J':30,
  'f3.C':20,'f4.h':10,'f4.G':15,'f5.G':15,'f6.G':10,'f7.G':15,'f8.C':25,'f9.g':20,'f9.G':20,
}
/** 原委托的战利品按实例结算，不参与对基础金币的倍率计算。 */
export const spoils: Record<string,number> = { 'f4.f':15, 'f5.A':15, 'f5.B':20, 'f7.F':30 }
export const foodDrops: Record<string,string> = { 'f4.T':'skewer', 'f6.B':'onion' }
export const gems: Record<string,Partial<Stats>> = {
  '剑晶':{ atk:5 },'魔晶':{ mag:5 },'蓝晶':{ def:3 },'赤晶':{ atk:3,mag:3 },'命晶':{ max:50 },
}

export interface Item { name: string; icon: string; note: string; heal?: number }
export const tonicShield=120
const food = (name: string, heal: number, icon='bread'): Item => ({ name, icon, note:'战斗外恢复 ' + heal + ' 生命。', heal })
export const items: Record<string,Item> = {
  yellow:{name:'黄钥匙',icon:'yellow',note:'打开一扇民用黄门。'},
  blue:{name:'蓝钥匙',icon:'blue',note:'打开一扇检修蓝门。'},
  red:{name:'红钥匙',icon:'red',note:'打开王座入口的红门。'},
  small:food('小型恢复药剂',100,'vial'), medium:food('中型恢复药剂',150,'potion'),
  exhibit:food('展品药剂',180,'elixir'),
  bread:food('奶油面包',150), mushroom:food('烤蘑菇',150,'roast'),
  onion:food('葱香面包',125,'onion'), skewer:food('末日烤串',125,'skewer'),
  tonic:{name:'旧军护盾剂',icon:'tonic',note:'开战获得 '+tonicShield+' 护盾。'},
  oil:{name:'磨刃油',icon:'oil',note:'前三次正常行动双攻提高 15%。'},
  revive:{name:'自动急救剂',icon:'revive',note:'本场首次受到致命伤害时保留 1 生命。'},
  scroll:{name:'裂甲卷轴',icon:'scroll',note:'开战时敌人防御降低 30%，持续敌方三次正常行动。'},
  stone:{name:'界石',icon:'star',note:'传说升阶材料。下一章解锁二阶。'},
  letter:{name:'陆长生的遗嘱',icon:'case.will',note:'纸鸟送来的最后一份委托。去停战广场烤摊旁，看看倒扣的铜冠。'},
  writ:{name:'封存令',icon:'case.warrant',note:'魔王城警备局签发。北门凭此放行。边上另添了一行，「别拿这张纸去赊账。」'},
  pass:{name:'结案回执',icon:'pass',note:'异常犯罪对策科 · 密件 001。沈鸢亲笔批注，「取证工作室解封。窗户修好再还钥匙。」'},
}
export const battleItems = ['tonic','oil','revive','scroll']
export interface Product { price: number; count: number; stock?: string }
export const stock: Record<string,Product> = {
  steel:{price:45,count:1},yellow:{price:35,count:2},blue:{price:80,count:1},red:{price:200,count:1},
  medium:{price:30,count:3,stock:'supply'},bread:{price:30,count:3,stock:'supply'},mushroom:{price:30,count:3,stock:'supply'},
  tonic:{price:40,count:2},oil:{price:35,count:2},revive:{price:60,count:1},scroll:{price:60,count:1},
}
export const shops: Record<string,string[]> = {
  七号铁匠铺:['steel','yellow','blue'], 小青药摊:['medium','tonic','oil'],
  阿禾面包房:['bread'], 末日烧烤:['mushroom'], 八号旧铺:['red','revive','scroll'],
}
