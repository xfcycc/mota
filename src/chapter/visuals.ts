import { mentorIcon } from './icons'
import { foeMap } from './content/enemies'
import { gear, loot } from './content/items'
import { mentorKeys } from './content/jobs'
import { lessonAt } from './content/lessons'
import { isDoor, isEnemy, siteKey, type Site } from './content/tower'
import { residentPresent } from './residents'
import { hidden } from './world'
import type { Run } from './model'

export function enemyRank(o:Site) {
  if (o.role==='chief') return '楼层守将'
  if (o.role==='sentry') return '守关怪'
  if (o.light) return '轻装兵'
  if (o.kind==='boss') return '世界首领'
  if (o.kind==='elite') return '精英'
  return o.kind==='hard'?'强力普通怪':'普通怪'
}

const props: Record<string,string> = {
  'hall.L':'guildmistress','hall.E':'clerk','hall.R':'register','hall.S':'showSword',
  'f1.A':'grill','f1.C':'copperCrown','f1.G':'guild','f1.I':'inn','f1.B':'bakery','f1.F':'smithy','f1.P':'palace',
  'f1.Q':'herbalist','f1.N':'notice','f1.M':'scholar','f1.S':'statue','f1.a':'xiaoman','f1.b':'jarl',
  'f1.m':'granny','f1.o':'angler','f1.s':'jelly','f1.H':'shop',
  'inn.I':'hostess','inn.P':'kennel','inn.B':'register','inn.D':'bed','inn.C':'cat',
  'bake.A':'baker','bake.S':'breadStand','bake.O':'oven',
  'shop.A':'smith','shop.C':'apprentice','shop.S':'weapons','shop.T':'forge',
  'black.A':'dealer','black.R':'safe',
  'home.T':'table','home.W':'coatStand','home.H':'chair','home.D':'diary','home.C':'cabinet','home.M':'chart',
  'f2.N':'porter',
  'f3.J':'jelly','f3.O':'watchman','f3.R':'down','f3.T':'stele',
  'f4.T':'skewer','f4.M':'rune','f4.w':'crack','f5.H':'aid','f6.O':'postman','f6.B':'onion','f6.c':'timetable',
  'f7.J':'locker','f7.I':'clipboard','f8.O':'curator','f8.T':'down','f8.S':'exhibit',
  'f9.O':'stranger','f10.I':'stele','f10.T':'lectern','f10.L':'spyglass','f10.O':'chime',
}
export function enemyArt(o:Site) {
  return 'foe.'+foeMap[siteKey(o)]
}

export function siteArt(g:Run,o:Site) {
  const k=siteKey(o)
  if (hidden(g,o)) return k==='f3.R'?'sealed':k==='f8.T'?'gap':'crack'
  if (!residentPresent(g,k)) return k==='f3.J'?'helmet':'broom'
  if (k==='black.R' && g.bought.red) return 'emptySafe'
  if (k==='shop.K' && (g.bought.yellow??0)<2 && g.visited.includes('f5')) return 'yellow'
  if (k==='shop.K') return g.flags.power && !g.bought.blue?'blue':'keyStand'
  if (k==='f8.J' && !g.flags.latch) return 'window'
  if (mentorKeys.includes(k)) return mentorIcon(mentorKeys.indexOf(k))
  if (o.kind==='switch') return (k==='f7.L' ? g.flags.power : g.flags.latch) ? 'powered':'power'
  if (props[k]) return props[k]
  if (isEnemy(o)) return enemyArt(o)
  if (isDoor(o)) return o.kind+'Door'
  if (o.kind==='stairs') {
    if (o.code==='X' && o.scene!=='secret') return 'exit'
    if (o.code==='E') return 'lift'
    return o.code==='D'||o.code==='X'||k==='f4.Z'||k==='f9.J'||k==='f10.V'?'down':'up'
  }
  if (o.kind==='gate') return 'gate'
  if (o.kind==='heal') return o.tag==='小药'?'vial':'potion'
  if (o.kind==='gem') return ({'剑晶':'swordGem','魔晶':'magicGem','蓝晶':'blueGem','赤晶':'ruby','命晶':'lifeGem'} as Record<string,string>)[o.tag]
  if (o.kind==='key') return o.tag==='黄匙'?'yellow':o.tag==='蓝匙'?'blue':'red'
  if (o.kind==='gold') return 'coin'
  if (o.kind==='equip') return gear[loot[k]].icon
  if (o.kind==='skill') return lessonAt(g.job!,k)!.icon
  if (o.kind==='chest') return 'chest'
  return 'scroll'
}
/** 大地图的小物件减少金边与挂饰，保持实际落地尺寸。 */
export function fieldArt(g:Run,o:Site) {
  if (o.kind==='npc' && mentorKeys.includes(siteKey(o))) return 'master'+mentorKeys.indexOf(siteKey(o))
  if (siteKey(o)==='f1.H' && !hidden(g,o)) return 'exit'
  if (o.kind==='gold') return 'mapCoin'
  if (o.kind==='heal' && o.tag==='血瓶') return 'mapPotion'
  if (o.kind==='key' && o.tag==='黄匙') return 'mapKey'
  if (o.scene==='f2' && o.kind==='equip') return 'hat'
  return siteArt(g,o)
}
