import type { RoyalCut } from './royal'
import sealedVessel from '../chapter/sealed-vessel.mp3?url'

export const throne={title:'Sealed Vessel',url:sealedVessel}

// 时间按游戏内 MP3 的秒数标记。入场末尾的停顿留给台词，等镜头结束再进强拍。
const hall={start:0,end:37}
const entrance={start:37.1,end:42.9,hold:true}
const fight={start:43.04,end:133.8}
const lastLesson={start:134,end:196}
export type RoyalCue={part:{start:number;end:number;hold?:boolean};level:number}

// 以默认音乐音量 30% 为基准。只在段落改变时定位，同一段内的对白只调音量。
export const score={
  explore:{part:hall,level:20},
  entrance:{part:entrance,level:25},
  fight:{part:fight,level:30},
  coin:{part:fight,level:15},
  trap:{part:fight,level:12},
  pull:{part:fight,level:25},
  lesson:{part:lastLesson,level:12},
  question:{part:lastLesson,level:8},
  silence:{part:lastLesson,level:0},
  aftermath:{part:lastLesson,level:10},
} satisfies Record<string,RoyalCue>

/** 用字幕序号和距最后一击的秒数选取音量。暂停、跳过时跟随镜头进度。 */
export function royalCue(cut:RoyalCut,line:number,sinceStrike=0):RoyalCue {
  if (cut==='entrance') return score.entrance
  if (cut==='kneel') {
    if (line===4) return sinceStrike<2 ? score.silence : score.aftermath
    return line===2 ? score.question : score.lesson
  }
  if (line<0) return score.fight
  if (cut==='shatter') return score.coin
  // 小穗拔钉和最后的拦剑抬高音乐，给中间的台词留出空间。
  return line===9 || line===11 ? score.pull : score.trap
}
