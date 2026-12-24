import { gear, statText } from './content/items'
import { jobs, mentorKeys, skills } from './content/jobs'
import { tour, whereabouts } from './content/outings'
import { completed, courses, takeMaterial } from './content/lessons'
import { recordStory } from './content/dialogue'
import { sites } from './content/tower'
import { foeOf } from './content/enemies'
import { acquire } from './inventory'
import { has, remove, taken, type Run } from './model'

// 只在对应地点接话。不向主线目标、地图标记或角色的待办列表写入任何内容。
export const suiPrompts={
  greeting:'老大，等一下！我把刚才那笔账记完。……好啦，说吧。',
  comfort:'老大！……吓死我了。你先坐会儿，刚才那几下我都记下来了。',
  unread:'老大，书都快给你坐扁啦。带去问问师父？有个地方我越看越别扭。',
  bottle:'老大，先喘口气。你脚边那瓶红的，塞子还没拔呢。',
}
export const places={
  'f1.l':{event:'knot.shadow',where:'南街东口 · 补灯铺',topic:'看灯上的小人',action:'把灯转过来',leave:'先不动它',split:3,
    clue:'阿栎那盏走马灯上的小人，起手跟你师父一模一样。老大，第三下你仔细看！'},
  'f1.t':{event:'knot.sugar',where:'南街西口 · 糖画摊',topic:'试试糖画转盘',action:'把糖盘挪到另一边',leave:'先逛逛别处',split:2,
    clue:'老大，我有个案子要托你查。小芽那个糖盘，十七回，十七只兔子呀！'},
  'f1.e':{event:'knot.loop',where:'南街 · 河灯桥北头',topic:'让小穗教我打结',action:'把左手借给她',leave:'我再想想',split:2,
    clue:'上回警备局来领人，连绳子一块儿领走啦。去河灯桥，我教你个活结。'},
  'f1.w':{event:'knot.well',where:'公会东侧 · 钟楼街的旧井',topic:'数一数水里的太阳',action:'顺着红线往上提',leave:'先把井盖盖好',split:2,
    clue:'老大，公会东边那口井，你离近了看。里面有一圈金边，水一晃，它都不动。'},
  'f1.d':{event:'knot.ferry',where:'南街 · 渡口找铁皮',topic:'借看回程领号单',action:'对齐两排针眼',leave:'等风小点再看',split:2,
    clue:'老大，四楼墙上那排针眼，跟渡口的旧单子一样。咱们能先问问铁皮再拿吗？'},
}
export type CityPlace=keyof typeof places
export type Discovery=NonNullable<ReturnType<typeof discoveryAt>>

/** 已经有书就带去教学，避免刚拿到书又被指去搜下一本。 */
export function unreadLesson(g:Run) {
  if (g.job===null) return
  const j=g.job, item=courses[j].find(o=>o.skill && has(g,o.id) && !completed(g,o))
  if (!item?.skill) return
  const teacher=tour(g)[j], skill=skills[j][item.skill]
  return {kind:'practice' as const,site:teacher.site.scene===g.scene?mentorKeys[j]:teacher.entrance??mentorKeys[j],
    where:whereabouts(g,j),icon:item.icon,name:item.name,clue:suiPrompts.unread,
    effect:'背包已有 · '+skill.name+' · '+skill.info}
}

/** 预览与领取使用同一件实物。城里抄到的课本和塔里的原本只教同一招。 */
export function discoveryAt(g:Run,key:string) {
  if (g.job===null || !Object.hasOwn(places,key)) return
  const site=key as CityPlace, entry=places[site]
  if (g.storyLog.includes(entry.event)) return
  if (site==='f1.w' && !g.visited.includes('f2')) return
  if (site==='f1.d' && !g.visited.includes('f4')) return
  const item=site==='f1.w'?'lamp':site==='f1.t'?'compass':undefined
  if (item) {
    if (g.gear.includes(item)) return
    const {name,icon,stats,effect,slot}=gear[item]
    return {...entry,site,kind:'gear' as const,item,name,icon,effect:slot+' · '+statText(stats)+'。'+effect}
  }
  if (site==='f1.e') return {...entry,site,kind:'point' as const,name:'技能点 +1',icon:'star',
    effect:'可以精通一招已学技能，或提升职业被动。'}
  const id=site==='f1.l'?'manualC':'manualD'
  const lesson=courses[g.job].find(o=>o.id===id)!
  if (has(g,id) || completed(g,lesson) || taken(g,lesson.site)) return
  const skill=skills[g.job][lesson.skill!]
  return {...entry,site,kind:'book' as const,lesson,name:lesson.name,icon:lesson.icon,
    effect:skill.name+' · '+skill.info+'交给'+jobs[g.job].mentor+'练习，与 '+lesson.source+' 共用一本。'}
}

/** 玩家主动完成最后一个动作才落档。关闭预览、跳过开场或重读往事均不领物。 */
export function resolveDiscovery(g:Run,site:CityPlace) {
  if (g.scene!=='f1' || g.battle || g.pending) return
  const offer=discoveryAt(g,site)
  if (!offer) return
  let message:string
  if (offer.kind==='book') {
    message=takeMaterial(g,offer.lesson)
    if (!message) return
    remove(g,sites[offer.lesson.site])
  } else if (offer.kind==='gear') {
    message=acquire(g,offer.item)+' · 可在装备中穿戴'
  } else {
    g.points++
    message='学会了小穗的活结 · 技能点 +1'
  }
  recordStory(g,offer.event)
  return message
}

export type Need='hold'|'strike'|'study'
const suggestions:Record<Need,CityPlace[]>={
  hold:['f1.w','f1.e','f1.t'],
  strike:['f1.t','f1.e','f1.l','f1.d'],
  study:['f1.l','f1.d','f1.e'],
}
export function suggestDiscovery(g:Run,need:Need) {
  for (const key of suggestions[need]) {
    const offer=discoveryAt(g,key)
    if (offer) return offer
  }
}

/** 战败时优先照顾刚才没扛住的法术或差一点打完的残血敌人。 */
export function setbackNeed(g:Run):Need {
  const last=g.records[0]
  if (last.enemyMax && (last.enemyLeft??last.enemyMax)<last.enemyMax*.2) return 'strike'
  if (last.target && foeOf(sites[last.target]).stats.mag>0) return 'hold'
  return 'study'
}

export function smallTalkKey(g:Run) {
  const key=g.victory?'home':g.job===null?'braid':g.flags.power?'sound':
    g.visited.includes('f4')?'height':g.visited.includes('f2')?'mend':'pocket'
  return 'sui.'+key
}
