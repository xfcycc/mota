import plot from '../../../docs/ember-kingdom/dialogue/main.md?raw'
import residents from '../../../docs/ember-kingdom/dialogue/chats.md?raw'
import locations from '../../../docs/ember-kingdom/dialogue/places.md?raw'
import lessons from '../../../docs/ember-kingdom/dialogue/mentors.md?raw'
import meetings from '../../../docs/ember-kingdom/dialogue/meetings.md?raw'
import { has, taken, type Run } from '../model'
import { chiefs, scenes, sites, siteKey } from './tower'
import { jobs } from './jobs'
import { preferences } from './outings'

export interface Exchange {
  title: string
  cue?:string
  lines: { speaker:string; words:string; icon?:string; mood?:string }[]
}

/** 原稿的二级标题标明场景或人物，三级标题下每项是一句对白。 */
function readPages(source:string) {
  return Object.fromEntries(source.replaceAll('\r','').split(/^## /m).slice(1).map(block=>{
    const [intro,...sections]=block.split(/^### /m)
    const [heading,...paragraphs]=intro.trim().split(/\n\n+/)
    const [,title,key]=heading.match(/^(.+) `([\w.]+)`$/)!
    const exchanges:Exchange[]=sections.map(section=>{
      const [title,...lines]=section.trim().split(/\n+- /)
      return { title, lines:lines.map(line=>{
        const split=line.indexOf('　')
        return {speaker:line.slice(0,split),words:line.slice(split+1)}
      }) }
    })
    return [key,{ key, title, paragraphs, exchanges }] as const
  }))
}

export const mainStory=readPages(plot)
export const chats=readPages(residents)
export const places=readPages(locations)

// 一次相遇只触发眼前这段事。人名和物件使用地图编号，前后两次对峙分别记账。
const cues:Record<string,string>={
  'f1.a':'001', 'hall.E':'002', 'hall.R':'003', mentor:'004',
  letter:'005 008 009', 'hall.L':'006 007',
  'f1.b':'010', 'bake.A':'011', 'f1.A':'012', 'f1.S':'013', grill:'014',
  crown:'015 016 017 018 019', bakery:'020 021',
  f2:'022', 'f2.K':'023 024', camp:'025 026', 'f2.N':'027 028 029',
  'f2.before':'030', 'f2.after':'030-2',
  f3:'031', lamps:'032', 'f3.d':'033', 'f3.Y':'034', 'f3.T':'035',
  knock:'036 037', 'f3.O':'038 039', 'f3.before':'040', 'f3.after':'040-2',
  f4:'041 042', 'f4.w':'043 044', shaft:'045 046', 'f4.E':'047 048',
  'f4.before':'049', 'f4.after':'049-2',
  f5:'050', 'f5.H':'051 055 056', west:'052', east:'053', banner:'054',
  'f5.p':'057', 'f5.before':'058', 'f5.after':'058-2',
  f6:'059', 'f6.C':'060', 'f6.O':'061 062', 'f6.B':'063', letterbox:'064 065 066',
  'f6.c':'067', 'f6.before':'068', 'f6.after':'068-2',
  f7:'069', dogs:'070', 'f7.J':'071', fire:'072 073', 'f7.I':'074',
  'f7.before':'075', 'f7.after':'075-2', power:'076 077 078', freight:'079 080 081',
  f8:'082', 'f8.C':'083', sword:'084', 'f8.O':'085 086 087', 'f8.J':'088',
  mirror:'089 090', 'f8.before':'091', 'f8.after':'091-2',
  f9:'092 093', witness:'094 095', shields:'096', echo:'097', 'f9.O':'098 099 100',
  'f9.before':'101', 'f9.after':'101-2',
  f10:'102', 'f10.L':'103', 'f10.I':'104', lock:'105', 'f10.T':'106', 'f10.O':'107',
  'f10.R':'108', 'f10.before':'109', throne:'110 111 112 113 114 115 116 117',
  encore:'118', window:'119', 'f10.U':'120',
}
const byId=new Map(Object.values(mainStory).flatMap(page=>page.exchanges.map(exchange=>
  [exchange.title.split('　')[0],{page,exchange}] as const)))

// 便笺沿用柜台上的选项和提示，改过主意也能回看当时打听过的人。
const notes={
  key:'betty',title:'1F 公会柜台 · 贝蒂的便笺',paragraphs:[],
  exchanges:preferences.map((option,j)=>({
    title:j+'　'+jobs[j].title+' · '+jobs[j].mentor,
    lines:[
      {speaker:'你',words:option.wish+'。'},
      {speaker:'贝蒂',words:'去找'+jobs[j].title+'导师'+jobs[j].mentor+'吧！'+option.betty},
      {speaker:'贝蒂',words:option.look+'。认准啦！'},
    ],
  })),
}
// 每位导师各有相遇和授课两页。只收录本局实际遇见的分支。
for (const page of Object.values({...readPages(lessons),...readPages(meetings),notes})) {
  for (const exchange of page.exchanges) {
    const [item,title]=exchange.title.split('　')
    const id=page.key+'.'+item
    exchange.title=title
    cues[id]=id
    byId.set(id,{page,exchange})
  }
}

/** 不依赖每一步的行走方向。只在走近地标时听到现场的谈话，绕路也不会被拉过去。 */
const landmarks:Record<string,[string,string,number][]>={
  f1:[['grill','C',2]],
  f2:[['camp','4',1]],
  f3:[['lamps','p',2],['lamps','q',2],['knock','O',3]],
  f4:[['shaft','E',3]],
  f5:[['west','Y',2],['east','B',2],['banner','F',2]],
  f6:[['letterbox','h',3]],
  f7:[['dogs','d',2],['dogs','e',2],['fire','F',2]],
  f8:[['sword','S',3],['mirror','W',3]],
  f9:[['shields','W',2],['echo','H',2],['witness','O',3]],
  f10:[['lock','R',1]],
}
export function passingStory(g:Run) {
  const width=scenes[g.scene].width
  for (const [event,code,range] of landmarks[g.scene]??[]) {
    if (g.storyLog.includes(event)) continue
    if (event==='grill' && !has(g,'letter')) continue
    if (event==='lock' && taken(g,'f10.R')) continue
    if (event==='fire' && taken(g,'f7.F')) continue
    const pos=sites[g.scene+'.'+code].pos
    const distance=Math.abs(g.pos%width-pos%width)+Math.abs(Math.floor(g.pos/width)-Math.floor(pos/width))
    if (distance<=range) return event
  }
}

export function eventDialogue(event:string) {
  return cues[event].split(' ').map(id=>({...byId.get(id)!.exchange,cue:id}))
}
export const knownStory=(event:string)=>Object.hasOwn(cues,event)

/** 只有真正触发的事件才写进本局履历。读回旧进度后可以在原处重新经历。 */
export function recordStory(g:Run,event:string) {
  if (!knownStory(event) || g.storyLog.includes(event)) return []
  g.storyLog.push(event)
  return eventDialogue(event)
}

/** 初次见面按当前进度接话，避免碰过铜冠又开口借、通了电还等修货梯。 */
export function meetStory(g:Run,key:string) {
  if (key==='hall.L' && g.job===null) return recordStory(g,'mentor')
  if (g.victory && (key==='f1.a' || key==='f1.b')) return []
  if (key==='f1.A' && g.job===null) return []
  if (key==='f1.A' && has(g,'writ')) return recordStory(g,'f1.S')
  if (key==='f2.N' && g.flags.power) return []
  if (key==='f10.L' && g.victory) return recordStory(g,'window')
  if (key==='f10.I' && g.victory) return []
  return recordStory(g,key)
}

/** 旧版没有逐段记录，只恢复有地点、调查、战果或剧情进度作证的事件。 */
export function restoreStory(g:Run) {
  g.storyLog=[]
  for (const scene of g.visited) {
    recordStory(g,scene)
    if (scene==='hall' && g.job!==null) {
      recordStory(g,'mentor')
      recordStory(g,'letter')
    }
    for (const o of scenes[scene].sites) {
      const key=siteKey(o)
      if (key==='hall.L' && g.job===null) continue
      if (g.flags[key] || g.removed[o.id]) recordStory(g,key)
    }
    if (scene==='f1' && has(g,'writ')) recordStory(g,'crown')
    if (chiefs[scene] && g.removed[chiefs[scene].id]) {
      recordStory(g,scene+'.before')
      recordStory(g,scene+'.after')
    }
    if (scene==='f7' && g.flags.power) recordStory(g,'power')
  }
  if (g.victory) {
    recordStory(g,'f10.before')
    recordStory(g,'throne')
  }
}

/** 按发生顺序归入对应章节，回访旧层时默认定位到最近发生的一节。 */
export function storyPages(g:Run) {
  const pages=new Map<string,typeof mainStory[string]>()
  for (const event of g.storyLog) {
    for (const id of cues[event].split(' ')) {
      const {page,exchange}=byId.get(id)!
      const part=pages.get(page.key)??{...page,exchanges:[]}
      part.exchanges.push(exchange)
      pages.delete(page.key)
      pages.set(page.key,part)
    }
  }
  return [...pages.values()]
}
