import { has, streamSeed, type Run } from '../model'
import { eventDialogue, recordStory, type Exchange } from './dialogue'
import { courses, takeMaterial } from './lessons'
import { isActive } from './jobs'
import { sites, scenes } from './tower'

type Spot=[site:string,label:string]
export interface Mystery {
  id:string; floor:number; title:string; guest:string; world:string; icon:string
  start:Spot; clues:[Spot,Spot,Spot]; deduction:Spot; options:string[]; answer:number
  check:Spot; visit:Spot
}
export const cases:Mystery[]=[
  {id:'file1',floor:2,title:'一只猫，三份赏金',guest:'贝蒂',world:'余烬王国',icon:'guest0',
    start:['hall.E','看看寻猫启事'],clues:[['inn.C','量窗台上的爪印'],['f1.A','问问将军的午饭'],['f1.m','看看失踪的篮子']],
    deduction:['hall.E','比对三份寻猫启事'],options:['三只猫分头偷东西','一只母猫在另找窝','旅馆抱走了玛莎的猫'],answer:1,
    check:['inn.D','沿着毛巾线头掀起床单'],visit:['inn.C','看看窗台上的一家子']},
  {id:'file2',floor:3,title:'比闪电更快的人',guest:'御坂美琴',world:'学园都市',icon:'guest1',
    start:['f1.z','看看冒电的计时器'],clues:[['f1.p','请冠军换张桌子'],['jewel.T','检查东窗的镜片'],['stars.T','把镜筒对准三号桌']],
    deduction:['f1.z','找美琴还原抢跑'],options:['感应发令杆的电流','按钮接触不良','观察镜中发令人的手'],answer:2,
    check:['jewel.A','请切石师放下窗帘再测一轮'],visit:['f1.t','问美琴青蛙的事']},
  {id:'file3',floor:4,title:'三条路上的同一批劫匪',guest:'黄蓉',world:'山河九州',icon:'guest2',
    start:['shop.A','追问三趟失镖'],clues:[['f1.u','单独告诉管账走官道'],['lion.A','只给马夫看山路图'],['f1.d','告诉趟子手改走水路']],
    deduction:['f1.A','与黄蓉核对三次响声'],options:['有人在货栈隔墙偷听','趟子手通风报信','管账把账本卖了'],answer:0,
    check:['f1.u','对着铜管宣布走地道'],visit:['bake.A','看看黄蓉的菜单']},
  {id:'file4',floor:5,title:'一枚被花了七次的金币',guest:'露西亚',world:'七曜大陆',icon:'guest3',
    start:['f1.u','替公证人核对七张收据'],clues:[['jewel.A','比对牙印和七张拓片'],['shop.C','检查保险箱的工图'],['f1.x','询问每一声铃响']],
    deduction:['f1.u','还原每五分钟的付款'],options:['箱底藏有暗道','测试币复位后再次验款','牙印由同一副模具铸成'],answer:1,
    check:['f1.x','让卸货工接通展示机，等一次回铃'],visit:['f1.d','读露西亚的新合同']},
  {id:'file5',floor:6,title:'一夜之间的百年灵草',guest:'厉先生',world:'太虚仙域',icon:'guest4',
    start:['garden.A','问青衫客在看什么'],clues:[['f1.Q','验瓶中灵液'],['jewel.T','调出花盆底座订单'],['mill.T','给小齿轮上弦']],
    deduction:['garden.A','解释密室里的百年参'],options:['破窗换药后补上玻璃','灵液见月光才生效','两只种植槽在底座里换位'],answer:2,
    check:['garden.T','绕到花架背面，拨动底座'],visit:['f1.y','看看新芽上的绿水珠']},
  {id:'file6',floor:8,title:'大圣丢了一根毛',guest:'孙悟空',world:'洪荒三界',icon:'guest5',
    start:['f6.O','拆开天庭协查函'],clues:[['f1.A','核对十六串烤肉'],['shop.A','查那根空心棒'],['inn.I','查三间客房的登记']],
    deduction:['circus.T','对照口供和戏服上的纸条'],options:['演员戴了记忆面具','毫毛变出了三个分身','真大圣忘了付账'],answer:0,
    check:['circus.A','问台本上没写过的问题，再查信封'],visit:['f1.y','请大圣翻个筋斗']},
]
export const availableCases=(g:Run)=>cases.filter(c=>g.job!==null && g.visited.includes('f'+c.floor))
export const caseEvents=['a','b','c']
export function caseSteps(g:Run,c:Mystery) {
  const seen=(part:string)=>g.storyLog.includes(c.id+'.'+part)
  const step=([site,label]:Spot,part:string)=>({site,label,part,c})
  if (!seen('open')) return [step(c.start,'open')]
  if (seen('end')) return [step(c.visit,'visit')]
  const clues=c.clues.map((spot,i)=>step(spot,caseEvents[i])).filter(t=>!seen(t.part))
  if (clues.length) return clues
  return seen('solve')?[step(c.check,'end')]:[step(c.deduction,'ask')]
}
export type CaseStep=ReturnType<typeof caseSteps>[number]
export const pendingSteps=(g:Run)=>availableCases(g).flatMap(c=>caseSteps(g,c))
export function caseLocation(site:string) {
  const o=sites[site]
  return scenes[o.scene].name+' · '+o.title
}
export const doorOf=(site:string)=>scenes.f1.sites.find(o=>o.target===sites[site].scene+'.X')

/** 抽取只依赖存档种子和已结案数。教材在包里或已学会都从池中移除。 */
export function finishCase(g:Run,c:Mystery) {
  if (g.job===null || caseSteps(g,c)[0].part!=='end') return
  const n=cases.filter(file=>g.storyLog.includes(file.id+'.end')).length
  const pool=courses[g.job].filter(o=>o.id.startsWith('case') && o.skill && !g.learned[o.skill] && !has(g,o.id) && (n || isActive(o.skill)))
  if (!pool.length) return
  const item=pool[streamSeed(g.seed,'teaching/'+n)%pool.length]
  if (!item || !takeMaterial(g,item)) return
  const event=c.id+'.end'
  g.flags[event+'.'+item.id]=true
  recordStory(g,event)
  return item
}
export function clueSummary(c:Mystery,part:string) {
  return eventDialogue(c.id+'.'+part)[0].lines.find(l=>l.evidence)?.evidence
}

/** 结案后的街头小戏只供选听，不计任务进度和奖励。 */
const reunions=[
  {site:'f1.A',needs:[3,4,6],title:'第六盘试菜',lines:[
    ['黄蓉','这盘我少搁了半勺盐。大圣，和上一盘比呢？'],
    ['孙悟空','上一盘？哪一盘？你再烤一盘，俺老孙比比！'],
    ['露西亚','第六次了。这笔钱到底列在试制费里，还是招待费里？'],
    ['你','小穗，别回头。咱们只是路过。'],
  ]},
  {site:'f1.Q',needs:[4,5],title:'请填写真名',lines:[
    ['露西亚','这包药材要过海。请在这里填真名、曾用名和担保人。'],
    ['厉先生','……若是替朋友买的呢？'],
    ['露西亚','还有一张代购单。请填朋友的真名、曾用名……'],
    ['小穗','老大，他把药放回去了。'],
  ]},
  {site:'f1.l',needs:[2],title:'一盏不用换油的灯',lines:[
    ['御坂美琴','借我一盏旧灯试试？这点电，只够亮一小会儿。'],
    ['阿库娅','让开让开！我给你变个大水球，照得整条街都亮！'],
    ['小穗','老大，公会的赔偿单在哪儿领呀？'],
    ['你','先把她俩分开！'],
  ]},
]
export function reunionAt(g:Run,site:string):Exchange|undefined {
  const scene=reunions.find(s=>s.site===site && s.needs.every(i=>g.storyLog.includes('file'+i+'.end')))
  if (scene) return {title:scene.title,lines:scene.lines.map(([speaker,words])=>({speaker,words,textOnly:true}))}
}
