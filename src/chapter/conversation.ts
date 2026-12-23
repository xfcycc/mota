import { computed, ref, shallowRef } from 'vue'
import { jobs } from './content/jobs'
import { chiefs, siteKey } from './content/tower'
import { foeMap } from './content/enemies'
import { jobIcon, mentorIcon } from './icons'
import type { Exchange } from './content/dialogue'
import type { Job, Skill } from './model'

export type Choice = {label:string;hint?:string;icon?:string;primary?:boolean;action:()=>void}
export interface ConversationOptions {
  auto?:boolean
  choices?:Choice[]
  done?:()=>void
  demo?:{job:Job;skill?:Skill}
  note?:string
  from?:number
  leave?:()=>void
}
type Line=Exchange['lines'][number]
type Spoken=Line & {title:string;expression:number}
export type Present=(parts:Exchange[],options?:ConversationOptions)=>void

// 每个字对应原稿的一句。未指定的句子沿用普通神态。
const moods:Record<string,string>={
  '001':'常窘笑笑','002':'常常窘笑','003':'惊常笑窘','004':'惊笑惊常常笑',
  '005':'惊惊肃惊窘','006':'惊肃惊窘','007':'惊笑常笑窘','008':'惊肃惊窘','009':'肃惊笑',
  '010':'常窘常常惊','011':'常常肃惊肃','012':'常窘常窘','013':'常常羞常','014':'常惊常惊笑',
  '015':'肃惊惊惊','016':'肃常肃惊肃','017':'惊肃肃肃','018':'常肃惊悲','019':'惊肃肃肃肃',
  '020':'常惊肃常笑','021':'肃肃常窘','022':'怒惊常惊',
  '023':'常常惊肃','024':'常常肃常','025':'肃常惊常笑','026':'常窘笑肃','027':'常常惊窘',
  '028':'常惊常惊窘','029':'肃肃肃肃','030':'肃肃','030-2':'常笑笑',
  '031':'常肃笑惊笑','032':'常肃惊肃','033':'常常常惊窘','034':'惊常常常','035':'肃肃常笑',
  '036':'常肃惊常','037':'肃惊常肃肃','038':'常窘常笑','039':'肃肃肃常','040':'肃肃','040-2':'常笑笑',
  '041':'常常惊窘笑','042':'肃惊笑窘常','043':'惊肃惊常','044':'常笑惊窘',
  '045':'惊肃常常','046':'惊常肃肃','047':'常常窘笑','048':'常肃惊肃','049':'肃肃','049-2':'肃惊窘',
  '050':'常肃惊怒','051':'惊肃肃肃窘','052':'惊窘窘窘','053':'惊肃肃肃肃','054':'怒肃肃肃',
  '055':'肃肃常肃','056':'惊常常笑','057':'肃窘怒常惊','058':'肃肃','058-2':'惊惊肃',
  '059':'肃惊肃肃常','060':'常肃惊笑','061':'肃肃肃肃肃','062':'肃常肃肃','063':'常常窘窘',
  '064':'常肃肃肃肃','065':'常笑肃肃悲','066':'肃惊肃肃常','067':'常常肃常肃','068':'肃肃','068-2':'常惊笑',
  '069':'常肃惊窘','070':'常常惊常常窘','071':'常常惊笑','072':'常常肃肃','073':'常常肃肃',
  '074':'肃常肃常肃','075':'肃肃','075-2':'惊惊窘','076':'笑惊笑','077':'常常肃肃','078':'肃肃肃肃悲',
  '079':'常笑常怒','080':'常常窘羞','081':'常肃惊窘','082':'常惊肃常常窘','083':'常常惊常窘',
  '084':'常常常窘笑','085':'肃肃肃肃','086':'常惊肃惊肃','087':'常常肃常','088':'常常惊窘',
  '089':'肃肃惊常','090':'窘常肃肃常','091':'肃肃','091-2':'常笑常',
  '092':'肃惊肃常常','093':'常常常肃惊窘','094':'肃肃惊肃','095':'肃肃常肃肃','096':'肃肃肃肃',
  '097':'肃肃肃肃','098':'肃肃肃悲','099':'肃常肃笑','100':'肃肃肃肃','101':'肃肃','101-2':'肃常笑',
  '102':'常肃惊肃','103':'常常常常羞窘','104':'肃肃肃肃','105':'肃肃肃肃','106':'惊常常肃','107':'常常笑窘',
  '108':'肃肃肃肃肃肃','109':'肃肃','110':'肃肃肃肃','111':'肃惊肃常',
  '112':'常肃常肃','113':'肃羞肃窘','114':'肃肃肃肃肃','115':'惊肃惊肃肃',
  '116':'肃肃肃肃','117':'惊惊常笑','118':'惊笑惊笑笑','119':'笑肃惊肃笑','120':'常肃肃肃笑',
  'meet0.0':'常常惊窘','meet0.1':'常惊常窘','meet0.2':'常惊常窘','meet0.3':'常惊常窘',
  'meet1.0':'常窘惊笑','meet1.1':'常笑常笑','meet1.2':'常惊常窘','meet1.3':'常惊常笑',
  'meet2.0':'常怒惊窘','meet2.1':'常惊常窘','meet2.2':'常笑惊笑','meet2.3':'常惊常窘',
  'meet3.0':'常惊常窘','meet3.1':'常惊常笑','meet3.2':'常惊常窘','meet3.3':'常常惊肃',
  'meet0.pitch':'常常窘羞','meet1.pitch':'常常常笑','meet2.pitch':'常笑惊笑','meet3.pitch':'常肃惊常',
  'mentor0.token':'常笑常笑窘','mentor1.token':'常常笑惊笑','mentor2.token':'笑惊常笑窘','mentor3.token':'常惊肃肃笑',
  'mentor0.manualC':'常窘笑肃笑','mentor0.trace':'常常肃肃窘','mentor0.manualD':'肃常惊肃笑',
  'mentor0.relic':'常常笑惊羞','mentor0.manualY':'肃惊常肃笑',
  'mentor1.manualC':'常惊窘笑常','mentor1.trace':'常肃笑惊窘','mentor1.manualD':'笑常常肃笑',
  'mentor1.relic':'常肃常惊羞','mentor1.manualY':'肃惊常肃笑',
  'mentor2.manualC':'常窘惊常笑','mentor2.trace':'肃笑惊惊羞','mentor2.manualD':'常窘笑肃笑',
  'mentor2.relic':'惊常肃常笑','mentor2.manualY':'笑惊怒肃窘',
  'mentor3.manualC':'肃窘肃肃笑','mentor3.trace':'常肃惊常常','mentor3.manualD':'肃惊肃怒羞',
  'mentor3.relic':'常常笑常羞','mentor3.manualY':'肃肃常惊笑',
}
const portraits:Record<string,string>={
  ...Object.fromEntries(jobs.map((job,i)=>[job.mentor,mentorIcon(i)])),
  ...Object.fromEntries(Object.values(chiefs).map(o=>[o.title,'foe.'+foeMap[siteKey(o)]])),
  小满:'xiaoman',加尔:'jarl',贝蒂:'clerk',莉薇娅:'guildmistress',奥古斯:'grill',阿禾:'baker',
  小青:'herbalist',梅露:'hostess',摩尔:'scholar',老莫:'angler',玛莎:'granny',咕叽:'jelly',三只手先生:'dealer',
  记忆里的阿禾:'baker',老巴:'smith',阿铜:'apprentice',井上的声音:'lift',门内的声音:'redDoor',
  骨头七号:'porter',老白:'watchman',老葛:'postman',馆长先生:'curator',无名的冒险者:'stranger',
  炉心:'foe.core',王座铠甲:'foe.throne',重甲卫兵乙:'foe.'+foeMap['f5.W'],重甲卫兵丙:'foe.'+foeMap['f8.W'],骸骨士兵:'foe.bone',
  小时候的你:'traveler',救护兵:'hero2',西垛弓手:'foe.bow',东垛弓手:'foe.bow',掌旗官:'foe.banner',
}
export function speakerArt(line:Line,job:Job|null) {
  return line.icon ?? (line.speaker==='你'?jobIcon(job):portraits[line.speaker]??'scroll')
}
export function phrase(speaker:string,words:string,icon?:string,mood?:string):Exchange {
  return {title:'',lines:[{speaker,words,icon,mood}]}
}
function perform(part:Exchange):Spoken[] {
  const title=part.title.replace(/^\d+(?:-\d+)?　/,'')
  const cues=moods[part.cue??'']
  return part.lines.map((line,i)=>{
    const mood=line.mood??cues?.[i]??(line.words.startsWith('……')?'窘':line.words.endsWith('？！')?'惊':'常')
    return {...line,title,expression:'常笑惊肃怒羞窘悲'.indexOf(mood)}
  })
}

/** 演出只持有临时台词和选项。跳过、自动播放和回看均不能代选。 */
export function createConversation() {
  const conversation=shallowRef<(ConversationOptions & {lines:Spoken[]})>()
  const cursor=ref(0)
  const speaking=computed(()=>conversation.value?.lines[cursor.value])
  const present:Present=(parts,options={})=>{
    const lines=parts.flatMap(perform).slice(options.from??0)
    if (!lines.length) { options.done?.();return }
    cursor.value=0
    conversation.value={...options,lines}
  }
  function conclude(choice?:Choice) {
    const active=conversation.value
    if (!active) return
    if (active.choices?.length && (!choice || !active.choices.includes(choice))) return
    conversation.value=undefined
    if (choice) choice.action()
    else active.done?.()
  }
  return {conversation,speaking,cursor,present,conclude}
}
