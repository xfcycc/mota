import { computed, ref, shallowRef } from 'vue'
import { jobs } from './content/jobs'
import { chiefs } from './content/tower'
import { enemyArt } from './visuals'
import { caseFrame } from './caseArt'
import { jobIcon, mentorIcon } from './icons'
import type { Exchange } from './content/dialogue'
import type { Job, Skill } from './model'

export type Choice = {label:string;hint?:string;icon?:string;primary?:boolean;action:()=>void}
export interface ConversationOptions {
  auto?:boolean
  choices?:Choice[]
  onPrompt?:()=>void
  done?:()=>void
  demo?:{job:Job;skill?:Skill}
  note?:string
  discovery?:{icon:string;name:string;effect:string;where:string}
  from?:number
  leave?:()=>void
}
type Line=Exchange['lines'][number]
type Spoken=Line & {expression:number;source:Line} & ReturnType<typeof caseFrame>
export type Present=(parts:Exchange[],options?:ConversationOptions)=>void

// 每个字对应一句表情。剧情和授课用事件编号，居民闲聊用话题名。
const moods:Record<string,string>={
  'file2.open':'常怒惊窘肃笑惊','file2.end':'常笑常惊笑羞','file2.visit':'笑常窘笑',
  'file3.open':'常笑惊笑常窘肃常','file3.end':'笑惊常惊笑常窘','file3.visit':'笑常笑',
  'file4.open':'肃怒窘笑常笑肃','file4.end':'常肃常肃怒肃笑笑常惊','file4.visit':'肃笑窘笑',
  'file5.open':'常肃惊常常窘','file5.end':'笑常惊窘笑常','file5.visit':'常肃笑笑惊常笑',
  'file6.open':'常肃笑惊怒常笑','file6.end':'肃笑常笑怒笑常窘惊笑笑常笑','file6.visit':'常笑常怒',
  'knot.shadow':'惊常窘笑惊','knot.sugar':'怒常常惊笑','knot.loop':'窘笑怒惊常',
  'knot.well':'惊肃惊常笑','knot.ferry':'常肃常惊笑羞',
  'sui.braid':'常窘惊笑笑','sui.pocket':'窘常窘笑','sui.mend':'常窘笑羞笑',
  'sui.height':'笑常笑笑','sui.sound':'常笑惊笑','sui.home':'常常悲悲笑',
  '缺了只耳朵':'常常惊窘笑惊笑','一盏歪灯':'常常惊笑','河灯往哪儿去':'常常惊笑',
  '001':'常肃常笑惊笑窘','002':'惊常窘笑笑常肃笑笑惊笑','003':'常窘惊笑窘','004':'常笑惊笑窘笑常窘','005':'笑肃惊常惊肃窘肃',
  '006':'常常惊肃','007':'惊笑窘常肃','008':'肃笑怒笑肃窘','009':'肃常惊肃','010':'常常常笑肃笑',
  '011':'笑常常笑惊肃窘','012':'常笑惊常笑常','013':'常常惊常笑常','014':'常常笑常窘','015':'肃肃惊肃肃肃',
  '016':'悲肃悲肃肃常惊','017':'肃怒常笑惊窘','018':'肃惊常常肃笑惊笑','019':'常窘惊笑笑','020':'常常笑笑笑',
  '021':'常笑常窘','022':'常惊笑','023':'常笑','024':'常','025':'肃窘',
  '026':'常','027':'常笑','028':'常','029':'常肃笑窘','030':'常肃',
  '030-2':'常笑笑惊肃肃肃','031':'常肃窘','032':'常常','033':'常常','034':'常笑',
  '035':'常常','036':'常常','037':'惊常常笑窘','038':'常笑','039':'窘',
  '040':'肃笑笑','040-2':'常笑惊肃惊','041':'笑','042':'常惊','043':'笑常惊常窘',
  '044':'常笑常常惊肃','045':'惊怒','046':'笑','047':'常','048':'常常',
  '049':'肃笑窘肃','049-2':'常笑窘笑','050':'常常','051':'惊肃常','052':'怒肃惊',
  '053':'肃惊常肃','054':'肃常肃','055':'常肃悲','056':'常笑','057':'常窘常笑笑',
  '058':'常惊常肃','058-2':'惊常窘肃肃','059':'常惊笑窘','060':'常常笑','061':'常常常窘',
  '062':'常笑常惊常','063':'惊笑笑惊','064':'常常肃','065':'常肃肃窘悲常','066':'常笑肃常惊肃',
  '067':'常笑窘','068':'肃肃笑','068-2':'肃笑常肃常怒肃','069':'常窘肃','070':'常笑',
  '071':'常笑','072':'常常惊常','073':'肃','074':'惊常悲','075':'肃常肃',
  '075-2':'惊肃常悲','076':'肃常悲惊肃','077':'肃常惊常肃常笑','078':'常惊窘悲常悲','079':'常笑',
  '080':'常笑','081':'笑','082':'常笑窘','083':'常惊笑','084':'常常笑笑',
  '085':'常','086':'肃','087':'常','088':'常常窘','089':'常肃惊常',
  '090':'常笑笑常悲笑','091':'肃常','091-2':'肃常常笑肃肃','092':'常','093':'常常',
  '094':'常肃','095':'悲','096':'常常','097':'常常','098':'常肃常',
  '099':'惊常常','100':'常笑','101':'肃笑肃惊肃','101-2':'惊常常肃笑肃惊悲肃','102':'常肃',
  '103':'常常窘','104':'肃窘常','105':'常笑','106':'常常','107':'常笑窘',
  '108':'惊常笑笑','109':'肃笑','109-2':'惊常窘笑肃','109-3':'肃窘惊笑惊窘肃惊笑肃肃怒','109-4':'肃肃悲常肃',
  '110':'惊常常悲','111':'常窘肃常肃惊常','112':'常笑肃笑肃窘','113':'常常常笑肃窘','114':'常惊常笑惊窘怒',
  '115':'常笑惊笑','116':'常笑常惊窘肃羞','117':'肃常窘悲悲常惊笑','118':'常常惊窘笑常笑','119':'惊常常笑',
  '120':'常笑怒窘笑','121':'常笑常常常常惊肃窘笑',
  'meet0.0':'常窘惊笑常窘窘','meet0.1':'常窘常笑','meet0.2':'常窘惊窘','meet0.3':'常窘窘','meet0.pitch':'常笑惊窘',
  'meet1.0':'常笑常笑','meet1.1':'常惊笑笑窘笑常窘惊常','meet1.2':'常笑常','meet1.3':'常窘惊窘','meet1.pitch':'常笑笑常',
  'meet2.0':'常怒窘怒','meet2.1':'常笑惊','meet2.2':'常惊窘笑笑笑常常惊笑','meet2.3':'常怒窘','meet2.pitch':'常笑常惊',
  'meet3.0':'常常窘笑','meet3.1':'常常惊肃','meet3.2':'常常窘','meet3.3':'常肃常常常窘笑笑','meet3.pitch':'常常惊笑',
  'mentor0.token':'常常常窘笑笑窘','mentor0.manualC':'常笑肃惊','mentor0.trace':'常常窘','mentor0.manualD':'常肃笑','mentor0.relic':'常笑笑',
  'mentor0.manualY':'常常笑肃惊','mentor1.token':'常惊笑常常笑笑','mentor1.manualC':'常惊笑惊','mentor1.trace':'常常窘','mentor1.manualD':'笑笑窘',
  'mentor1.relic':'常笑笑','mentor1.manualY':'常常笑肃笑','mentor2.token':'惊常笑惊惊笑羞','mentor2.manualC':'怒常窘常','mentor2.trace':'常笑笑',
  'mentor2.manualD':'窘笑惊','mentor2.relic':'常常笑','mentor2.manualY':'笑惊常肃惊','mentor3.token':'常惊常常笑肃笑','mentor3.manualC':'常惊肃窘',
  'mentor3.trace':'常常笑','mentor3.manualD':'常肃惊','mentor3.relic':'常笑笑','mentor3.manualY':'肃惊肃肃笑',
  '一个人的好处':'常常窘常笑常笑惊','左手':'笑常常笑惊笑','近路':'常惊常笑窘窘','等面包':'笑常惊常笑惊笑窘笑','画里的人':'常笑常笑惊窘',
  '第二杯':'常惊笑笑肃','握手':'窘常常笑惊常笑','喷水池':'常常笑窘常笑','别晃桌子':'笑肃惊常窘','看不见的剑':'常常惊常惊窘',
  '最后一块':'常常惊笑常羞','第五张船票':'常常常笑笑窘笑常笑','画像':'常笑常常笑怒','抽屉':'惊常常笑惊笑','我排哪队':'笑常常常惊笑',
  '旧表格':'常惊常窘窘常惊笑','微辣':'常惊常窘笑','陛下那一串':'常常笑笑笑','小名':'窘笑笑常窘笑','第十三个':'常笑肃笑窘笑',
  '单人间':'常常常惊笑','听声':'常常常笑笑','第一笔生意':'笑常常惊笑','长高':'常笑常窘怒','试药':'常窘惊常笑',
  '第三只手':'常笑笑惊笑窘','演魔王':'常窘惊常笑','爸爸的盔甲':'常常惊笑窘','小石甲':'窘常羞','钓鱼':'常常惊笑常窘',
  '勇者的猫':'常常常常惊笑','少了根骨头':'惊常笑','放假':'常笑','豆灯':'常笑','别碰玻璃':'惊窘笑',
  '一局棋':'常笑窘',
}
const portraits:Record<string,string>={
  小穗:'sui',陆长生:'sage',沈鸢:'inspector',宁宁:'pupil',莱因哈特:'instructor',
  陆长生的信:'case.will',陆长生的留声:'sage',留声片:'case.record',
  糖画师小芽:'sugarArtist',补灯匠阿栎:'lamplighter',摆渡人铁皮:'ferryman',
  ...Object.fromEntries(jobs.map((job,i)=>[job.mentor,mentorIcon(i)])),
  ...Object.fromEntries(Object.values(chiefs).map(o=>[o.title,enemyArt(o)])),
  小满:'xiaoman',加尔:'jarl',贝蒂:'clerk',莉薇娅:'guildmistress',奥古斯:'grill',阿禾:'baker',
  小青:'herbalist',梅露:'hostess',摩尔:'scholar',老莫:'angler',玛莎:'granny',咕叽:'jelly',三只手先生:'dealer',
  记忆里的阿禾:'baker',老巴:'smith',阿铜:'apprentice',井上的声音:'lift',门内的声音:'redDoor',
  骨头七号:'porter',老白:'watchman',老葛:'postman',馆长先生:'curator',无名的冒险者:'stranger',
  炉心:enemyArt(chiefs.f7),王座铠甲:'foe.throne',重甲卫兵乙:enemyArt(chiefs.f5),重甲卫兵丙:enemyArt(chiefs.f8),骸骨士兵:'foe.bone',
  小时候的你:'child',救护兵:'medic',西垛弓手:'foe.bow',东垛弓手:'foe.bow',掌旗官:'foe.banner',
  乌梅:'guest0',御坂美琴:'guest1',黄蓉:'guest2',露西亚:'guest3',厉先生:'guest4',韩立:'guest4',孙悟空:'guest5',记忆面具:'maskActor',
  见习骑士:'cadet',切石师:'gemcutter',磨坊主:'miller',报幕人:'ringmaster',草木学徒:'botanist',卸货工:'docker',值日官:'officer',
}
export function speakerArt(line:Line,job:Job|null) {
  return line.icon ?? (line.speaker==='你'?jobIcon(job):portraits[line.speaker]??'scroll')
}
export function phrase(speaker:string,words:string,icon?:string,mood?:string):Exchange {
  return {title:'',lines:[{speaker,words,icon,mood}]}
}
export function perform(part:Exchange):Spoken[] {
  const cues=moods[part.cue??part.title]
  return part.lines.map((line,i)=>{
    const mood=line.mood??cues?.[i]??(line.words.startsWith('……')?'窘':line.words.endsWith('？！')?'惊':'常')
    // 保留原句身份。相同的字句在不同场合可以分别配音或只显示字幕。
    return {...line,...caseFrame(part.cue,i+1),source:line,expression:'常笑惊肃怒羞窘悲'.indexOf(mood)}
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
