import { chiefs, isDoor, locationName, scenes, siteAt, siteKey, sites, type Scene, type Site } from './content/tower'
import { coins, foodDrops, gear, gems, items, loot, statText } from './content/items'
import { awaitingLetter, earn, give, has, remember, remove, sample, streamSeed, taken, type Run, type KeyColor } from './model'
import { acquire, grow, heal } from './inventory'
import { lessonAt, takeMaterial } from './content/lessons'
import { mentorKeys } from './content/jobs'
import { residentSite, tour } from './content/outings'

export const keyColors: KeyColor[] = ['yellow','blue','red']
export const isResource = (s:Site) => ['gem','chest','key','gold','equip','heal','skill'].includes(s.kind)
export const colorOf = (s:Site): KeyColor => s.tag==='黄匙'?'yellow':s.tag==='蓝匙'?'blue':'red'
export const hidden = (g: Run,s: Site) => s.kind==='secret' && !g.flags[siteKey(s)]

/** 只走到指定目标的邻格。门锁、机关和未开启的暗道仍需先站到旁边。 */
export function autoApproach(g:Run, o:Site) {
  if (isDoor(o) || o.kind==='switch' || o.kind==='gate') return false
  return o.kind!=='secret' || !!g.flags[siteKey(o)]
}

export function adjacent(scene: Scene, p: number, q: number) {
  return Math.abs(p%scene.width - q%scene.width) + Math.abs(Math.floor(p/scene.width)-Math.floor(q/scene.width)) === 1
}
export function neighbors(scene: Scene, p: number) {
  const w = scene.width
  return [p-w,p-1,p+1,p+w].filter(n=>n>=0 && n<scene.tiles.length && adjacent(scene,p,n))
}
// 只让有横向空位的居民离岗。摊主、狭窄过道与机关旁的居民留在原处。
export const strolls:Record<string,number>={
  'hall.A':1,'hall.B':-1,'hall.C':1,'hall.D':-1,'hall.E':-1,
  'f1.a':1,'f1.b':1,'f1.o':1,'f1.m':1,'f1.M':-1,'f1.s':-1,
  'bake.A':1,'shop.C':1,'black.A':1,'f2.N':-1,
}

/** 实际站位供地图、点选与寻路共用。静态站点始终保留原编号和初始位置。 */
export function residentPosition(g:Run,key:string) {
  return residentSite(g,key).pos+(g.strolling===key?strolls[key]:0)
}
function occupied(g:Run,s:Scene,p:number) {
  if (g.strolling && s.key===g.scene) {
    const base=residentSite(g,g.strolling)
    if (base.pos===p) return
    if (residentPosition(g,g.strolling)===p) return {...base,pos:p}
  }
  const fixed=siteAt(s,p)
  if (s.floor!==1) return fixed
  if (fixed && !mentorKeys.includes(siteKey(fixed))) return fixed
  return tour(g).find(place=>place.site.scene===s.key && place.site.pos===p)?.site
}
export function siteHere(g:Run, s:Scene, p:number) {
  const o = occupied(g,s,p)
  return o && !g.removed[o.id] ? o : undefined
}
export const isBottle=(o:Site)=>o.kind==='heal' && o.tag==='血瓶'
export const bottleAmount=(o:Site)=>o.bottleHp??200

/** 只记录玩家实际喝掉的血瓶。走过、满血或隔墙点选都不能消耗。 */
export function drinkBottle(g:Run,o:Site) {
  if (!isBottle(o) || o.scene!==g.scene || g.removed[o.id]) return 0
  if (g.pos!==o.pos && !adjacent(scenes[g.scene],g.pos,o.pos)) return 0
  const value=heal(g,bottleAmount(o))
  if (value) remove(g,o)
  return value
}
export function empty(g:Run, s:Scene, p:number) {
  const t = s.tiles[p]
  const o=occupied(g,s,p)
  return !!t && t!=='#' && t!=='~' && (!o || !!g.removed[o.id] || isBottle(o))
}
export function threats(g:Run, s:Scene) {
  return s.threats.filter(threat=>!threat.sources.some(key=>taken(g,key)))
}
export const inAura = (g:Run, o:Site) => threats(g, scenes[o.scene]).some(t => t.aura && t.cells.includes(o.pos))

/** 进格先算箭伤，再算按剩余生命扣除的夹击。 */
export function cost(threats: Scene['threats'], p:number, hp:number) {
  const on = threats.filter(d=>d.cells.includes(p))
  let loss = on.reduce((v,d)=>v+d.damage,0)
  for (const t of on) if (t.rate) loss += Math.floor(Math.max(0,hp-loss)*t.rate)
  return loss
}

/** 一次搜索同时比较全部合法落脚格，先比总伤害，再比步数。 */
export function route(g: Run, end: number | number[]): number[] {
  const s=scenes[g.scene]
  const goals=new Set((Array.isArray(end)?end:[end]).filter(p=>empty(g,s,p)))
  if (goals.has(g.pos) || !goals.size) return []
  const open=[g.pos], best=new Map([[g.pos,0]]), prev=new Map<number,number>()
  const factor=s.tiles.length+1, danger=threats(g,s)
  while (open.length) {
    let idx=0
    if (danger.length) for (let i=1;i<open.length;i++) if (best.get(open[i])!<best.get(open[idx])!) idx=i
    const u=open.splice(idx,1)[0]
    if (goals.has(u)) {
      const path=[]
      for (let p=u;p!==g.pos;p=prev.get(p)!) path.unshift(p)
      return path
    }
    const before=best.get(u)!, hp=g.hp-Math.floor(before/factor)
    for (const v of neighbors(s,u)) {
      if (!empty(g,s,v)) continue
      const loss=cost(danger,v,hp)
      // 自动接近对象时只找能生还的路。直接点选危险格时，最后一步由 move 判定回退。
      if (g.job!==null && loss>=hp && end!==v) continue
      const score=before+1+loss*factor
      if (score >= (best.get(v)??Infinity)) continue
      if (!best.has(v)) open.push(v)
      best.set(v,score)
      prev.set(v,u)
    }
  }
  return []
}

/** 致命的一步不提交。位置、生命、步数和足迹都留在上一个落脚点。 */
export function move(g:Run, to:number) {
  const s=scenes[g.scene]
  if (!empty(g,s,to) || !adjacent(s,g.pos,to)) return 'blocked'
  const loss=cost(threats(g,s),to,g.hp)
  if (loss && loss>=g.hp) return 'lethal'
  g.pos=to
  g.steps++
  const seen=g.walked[s.key]
  if (!seen.includes(to)) seen.push(to)
  if (loss) {
    g.hp-=loss
    g.lastMessage='地图伤害 · 生命 −'+loss
  }
  return 'moved'
}

export function blocked(g:Run, o:Site) {
  const chief=chiefs[o.scene]
  if (chief && !g.removed[chief.id] && (o.code==='U' || siteKey(o)==='f3.Z'))
    return '上行通道由'+chief.title+'镇守，先击败守将'
  switch(siteKey(o)) {
    case 'hall.X': return g.job===null && g.preference===null ? '先和柜台的贝蒂聊聊你想学什么' : ''
    case 'f1.U':
      if (g.job===null) return '先在城里找一位导师拜师'
      if (awaitingLetter(g)) return '先接过公会的纸鸟'
      return has(g,'writ')?'':'先去烧烤摊旁调查铜冠'
    case 'f1.P': return g.victory ? '' : '王宫旧区 · 工作室还贴着警备局的封条。'
    case 'f4.E': case 'f7.E': case 'f7.U': return g.flags.power ? '' : '停运中 · 请到七层配电室送电'
    case 'f8.J': case 'f9.J': return g.flags.latch ? '' : '门闩在遗址西台，从九层才能打开'
    case 'f10.V': return taken(g,'f10.R') ? '' : '从红门内侧回到九层'
    case 'f10.U': return g.victory ? '' : '王座铠甲挡住了北梯'
    default: return ''
  }
}
export function arrive(g: Run, scene: string, pos: number) {
  delete g.strolling
  g.scene=scene
  g.pos=pos
  remember(g.visited,scene)
  const cells=g.walked[scene] ??= []
  if (!cells.includes(pos)) cells.push(pos)
  g.lastMessage='抵达 '+locationName(scenes[scene])
}

/** 双向入口分别记住实地走过的落脚点，不能用一个楼层号横穿锁门。 */
export function travel(g:Run, o:Site) {
  if (blocked(g,o) || !o.target || o.landing===undefined || o.scene!==g.scene || !adjacent(scenes[g.scene],g.pos,o.pos)) return false
  const target=sites[o.target]
  if (!empty(g,scenes[target.scene],o.landing)) return false
  g.arrivals[siteKey(o)] ??= g.pos
  g.arrivals[o.target] = o.landing
  arrive(g,target.scene,o.landing)
  return true
}

/** 从玩家所在格沿实走过的无伤空地、已经通行的入口组成连通区。 */
export function flightNetwork(g:Run) {
  const accessible=new Set<string>()
  if (g.job===null) return accessible
  const endpoints:Record<string,string[]>={}
  const paths:Record<string,Set<number>>={}
  const danger:Record<string,Scene['threats']>={}
  for (const k of g.visited) {
    paths[k]=new Set(g.walked[k])
    danger[k]=threats(g,scenes[k])
  }
  for (const [key,p] of Object.entries(g.arrivals)) {
    const o=sites[key]
    if (o?.target && !blocked(g,o)) (endpoints[o.scene+':'+p]??=[]).push(key)
  }
  const seen=new Set<string>()
  const queue: [string,number][]=[]
  function add(key:string,pos:number) {
    const id=key+':'+pos
    if (seen.has(id) || !paths[key]?.has(pos) || !empty(g,scenes[key],pos)) return
    if (danger[key].some(d=>!d.aura && d.cells.includes(pos))) return
    seen.add(id)
    queue.push([key,pos])
  }
  add(g.scene,g.pos)
  for (let i=0;i<queue.length;i++) {
    const [k,p]=queue[i]
    for (const v of neighbors(scenes[k],p)) add(k,v)
    for (const key of endpoints[k+':'+p]??[]) {
      const to=sites[key].target!
      accessible.add(key)
      if (to in g.arrivals) add(sites[to].scene,g.arrivals[to])
    }
  }
  return accessible
}
export function fly(g:Run, key:string) {
  if (!flightNetwork(g).has(key)) return false
  arrive(g,sites[key].scene,g.arrivals[key])
  return true
}
export function remaining(g:Run, floor:number) {
  const counts:Record<string,number>={}
  for (const k of g.visited) {
    const s=scenes[k]
    if (s.floor!==floor) continue
    for (const o of s.sites) {
      if (g.removed[o.id] || !isResource(o)) continue
      const title=o.kind==='chest'?'宝箱':o.tag
      counts[title]=(counts[title]??0)+1
    }
  }
  const summary=Object.entries(counts).map(([label,n])=>label+' ×'+n).join('　')
  return {bottles:counts['血瓶']??0,summary:summary || '无剩余资源'}
}

export function unlock(g:Run, o:Site) {
  if (!isDoor(o) || g.removed[o.id]) return ''
  if (!has(g,o.kind)) return '需要一把'+items[o.kind].name
  give(g,o.kind,-1)
  remove(g,o)
  return o.title+'已开启 · '+items[o.kind].name+' −1'
}
/** 寄存室是独立的装备宝箱，沿用旧种子和掉落概率。 */
function luggage(g:Run) {
  const p=sample([streamSeed(g.seed,'lost-v1')])
  return p<.72?'ticket':p<.942?'tracks':p<.992?'roundTrip':'eleventh'
}
/** 宝箱演出与实际发放共用同一件装备，寄存室的结果不随播放次数改变。 */
export function treasure(g:Run,k:string) {
  return k==='f6.C'?'off'+g.job:k==='lost.A'?luggage(g):loot[k]
}
export function collect(g:Run, o:Site):string {
  if (g.removed[o.id] || g.job===null) return ''
  const k=siteKey(o)
  let result=''
  if (o.kind==='key') {
    const color=colorOf(o)
    give(g,color)
    result='获得'+items[color].name+' ×1'
  } else if (o.kind==='gem') {
    const values=gems[o.tag]
    grow(g,scenes[g.scene].floor+'F '+o.title,values)
    result=o.title+' · '+(values.max ? '生命与上限 +'+values.max : statText(values))
  } else if (o.kind==='heal' && o.tag==='小药') {
    give(g,'small')
    result='获得小型恢复药剂 ×1'
  } else if (foodDrops[k]) {
    const id=foodDrops[k]
    give(g,id)
    result='获得'+items[id].name+' ×1'
  } else if (o.kind==='skill') {
    result=takeMaterial(g,lessonAt(g.job,k)!)
  } else if (coins[k]) {
    earn(g,coins[k])
    result='金币 +'+coins[k]
  } else if (k==='f7.Q') {
    give(g,'stone')
    result='界石 +1'
  } else {
    const id=treasure(g,k)
    if (gear[id]) result=acquire(g,id)
  }
  if (result) remove(g,o)
  return result
}
