import plot from '../../../docs/ember-kingdom/dialogue/main.md?raw'
import residents from '../../../docs/ember-kingdom/dialogue/chats.md?raw'
import locations from '../../../docs/ember-kingdom/dialogue/places.md?raw'
import lessons from '../../../docs/ember-kingdom/dialogue/mentors.md?raw'
import meetings from '../../../docs/ember-kingdom/dialogue/meetings.md?raw'
import knots from '../../../docs/ember-kingdom/dialogue/knots.md?raw'
import cases from '../../../docs/ember-kingdom/dialogue/cases.md?raw'
import electives from '../../../docs/ember-kingdom/dialogue/electives.md?raw'
import { awaitingLetter, has, taken, type Run } from '../model'
import { chiefs, scenes, siteKey } from './tower'
import { jobs } from './jobs'
import { preferences } from './outings'

export interface Exchange {
  title: string
  cue?:string
  lines: { speaker:string; words:string; evidence?:string; icon?:string; mood?:string; textOnly?:boolean }[]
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
        // 引文是该句同时出示的物证，不属于演员朗读的字幕。
        const [speech,evidence]=line.split(/\n+> /)
        const split=speech.indexOf('　')
        return {speaker:speech.slice(0,split),words:speech.slice(split+1),evidence}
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
  'f10.R':'108', 'f10.before':'109', 'case.shatter':'109-2', 'case.decree':'109-3', 'case.kneel':'109-4',
  throne:'110 111 112 113 114 115 116 117',
  encore:'118', window:'119', 'f10.U':'120', 'case.box':'121',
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
      {speaker:'贝蒂',words:'那就找'+jobs[j].mentor+'吧。'+option.betty},
      {speaker:'贝蒂',words:option.look+'。认准啦！'},
    ],
  })),
}
const mentorPages=readPages(meetings)
// 只收录本局实际遇见的相遇、授课、同行故事和便笺。
for (const page of Object.values({...readPages(lessons),...mentorPages,...readPages(knots),...readPages(cases),...readPages(electives),notes})) {
  for (const exchange of page.exchanges) {
    const [item,title]=exchange.title.split('　')
    const id=page.key+'.'+item
    exchange.title=title
    cues[id]=id
    byId.set(id,{page,exchange})
  }
}

// 保留旧事件编号。玩家点击人物或调查点才听到开场，其他段落由玩家选听。
const introductions:Record<string,string>={
  'f2.N':'f2','f3.O':'f3','f4.M':'f4','f5.H':'f5','f6.O':'f6',
  'f7.I':'f7','f8.O':'f8','f9.O':'f9','f10.L':'f10',
}
const topics:Record<string,string[]>={
  'f1.A':['grill'], 'bake.A':['bakery'], 'f1.b':['f5.p'],
  'f2.N':['f2.K','camp','f2.N'],
  'f3.O':['lamps','f3.Y','knock','f3.O'],
  'f4.M':['f4.w','shaft'], 'f4.w':['f4.w'],
  'f5.H':['f5.H','west','east','banner'],
  'f6.O':['f6.C','f6.O','f6.B','letterbox'],
  'f7.I':['dogs','fire','f7.I','freight'],
  'f8.O':['f8.C','sword','f8.O','mirror'],
  'f9.O':['witness','shields','echo','f9.O'],
  'f10.L':['f10.L'], 'f10.I':['lock'], 'f10.O':['f10.R'],
}
/** 只列出当前可问的标题，选中后才记录到剧情回顾。 */
export function storyTopics(g:Run,key:string) {
  return (topics[key]??[]).filter(event=>{
    if (g.storyLog.includes(event)) return false
    switch(event) {
      case 'grill': return has(g,'letter')
      case 'bakery': return has(g,'writ')
      case 'f4.w': return !!g.flags['f4.w']
      case 'f5.p': return taken(g,event) && !g.victory
      case 'f2.K': case 'f3.Y': case 'f6.C': case 'f6.B': case 'f8.C': return taken(g,event)
      case 'f10.R': return !g.victory && taken(g,event)
      case 'f2.N': case 'shaft': return !g.flags.power
      case 'freight': return !!g.flags.power
      case 'fire': return !taken(g,'f7.F')
      case 'sword': return !taken(g,'f8.S')
      case 'lock': return !g.victory && !taken(g,'f10.R') && !has(g,'red') && !taken(g,'f4.R')
      case 'f10.L': return !g.victory
      default: return true
    }
  }).map(event=>({event,label:eventDialogue(event)[0].title.split('　')[1]}))
}

// 台本单独编排柜台问题和拜师确认，导出普通事件时不要把这六场再收一次。
export const storyEvents=Object.keys(cues)
function registerChoice(cue:string,page:typeof mainStory[string],part:Exchange) {
  const exchange={...part,cue}
  cues[cue]=cue
  byId.set(cue,{page,exchange})
  return exchange
}
export const deskPrompts=[
  '四位客人都肯教。按你说的，只教手上的真本事。想蹭哪堂课？',
  '又换？成。等我把上一张便笺翻过来。纸贵。',
].map((words,i)=>registerChoice('desk.'+i,notes,{
  title:i?'改主意':'挑老师',
  lines:[{speaker:'贝蒂',words,icon:'clerk',mood:'笑'}],
}))
// 现场先问再确认，案卷与配音仍使用同一组原句。
export const apprenticeship=jobs.map((job,j)=>registerChoice('accept.'+j,mentorPages['meet'+j],{
  title:job.mentor+' · 拜师',
  lines:[
    {speaker:job.mentor,words:job.invitation,mood:'肃'},
    {speaker:'你',words:job.answer},
    {speaker:job.mentor,words:job.gift},
  ],
}))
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

/** 校勘现场、隔离教材后，早先的目击证词不再作为实时事件触发。 */
export function meetStory(g:Run,key:string) {
  if (key==='hall.L' && g.job===null) return recordStory(g,'mentor')
  if (awaitingLetter(g) && (key==='hall.L' || key==='f1.A')) return []
  if (g.victory && (key==='f1.a' || key==='f1.b')) return recordStory(g,'encore')
  if (g.victory && ['f10.T','f10.O','f9.O','f8.O','f6.O'].includes(key)) return []
  if (key==='f1.A' && g.job===null) return []
  if (key==='f1.A' && has(g,'writ')) return recordStory(g,'f1.S')
  if (key==='f2.N' && g.flags.power) return []
  if (key==='f10.L' && g.victory) return recordStory(g,'window')
  if (key==='f10.I' && g.victory) return []
  return recordStory(g,introductions[key]??key)
}

/** 旧版没有逐段记录，只恢复有地点、调查、战果或剧情进度作证的事件。 */
export function restoreStory(g:Run) {
  g.storyLog=[]
  for (const scene of g.visited) {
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

/** 旧档仅按已收的便笺和正式选定的职业补回，独立试玩的预设职业没有选课记录。 */
function journalEvents(g:Run) {
  const log=[...new Set(g.storyLog)]
  const slips=log.filter(key=>key.startsWith('betty.'))
  deskPrompts.forEach(({cue},i)=>{
    if (slips[i] && !log.includes(cue)) log.splice(log.indexOf(slips[i]),0,cue)
  })
  if (g.job!==null && g.preference!==null) {
    const {cue}=apprenticeship[g.job]
    const letter=log.indexOf('letter')
    if (!log.includes(cue)) log.splice(letter<0?log.length:letter,0,cue)
  }
  return log
}

/** 按发生顺序归入对应章节，回访旧层时默认定位到最近发生的一节。 */
export function storyPages(g:Run) {
  const pages=new Map<string,typeof mainStory[string]>()
  for (const event of journalEvents(g)) {
    for (const id of cues[event].split(' ')) {
      const {page,exchange}=byId.get(id)!
      const part=pages.get(page.key)??{...page,exchanges:[]}
      part.exchanges.push({...exchange,cue:id})
      pages.delete(page.key)
      pages.set(page.key,part)
    }
  }
  return [...pages.values()]
}
