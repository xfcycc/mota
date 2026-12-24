import type { Job, Skill } from '../chapter/model'
import type { SoundCue } from './sound'

const styles: Record<Job, Record<Exclude<Skill,'E'> | 'normal', SoundCue>> = {
  0: { normal:'slash', A:'slash', B:'buff', C:'slash', D:'break', X:'thrust', Y:'backslash',
    F:'thrust',G:'buff',H:'break',I:'slash',U:'thrust',V:'backslash' },
  1: { normal:'bolt', A:'bolt', B:'meteor', C:'buff', D:'charge', X:'charge', Y:'spark',
    F:'spark',G:'ward',H:'meteor',I:'bolt',U:'bolt',V:'ward' },
  2: { normal:'bolt', A:'curse', B:'heal', C:'heal', D:'buff', X:'judgment', Y:'holy',
    F:'holy',G:'curse',H:'buff',I:'ward',U:'holy',V:'judgment' },
  3: { normal:'slash', A:'buff', B:'ward', C:'bash', D:'buff', X:'judgment', Y:'ward',
    F:'ward',G:'bash',H:'buff',I:'buff',U:'bash',V:'ward' },
}

/** 普攻的 key 为空。段号从 1 开始，即使前一刀被闪避也照常换手。 */
export function heroCue(job:Job, key:Skill|null, part=1):SoundCue {
  if (key==='E') return 'ward'
  if (job===0 && part%2===0) return 'backslash'
  if (job===0 && part%4===3) return 'thrust'
  return styles[job][key ?? 'normal']
}

const normal: Record<string, SoundCue> = {
  slime:'hit', bat:'bite', hound:'bite', golem:'hit', archer:'arrow', flame:'fire', core:'spark',
}
const special: Record<string, SoundCue> = {
  W:'bash', X:'heavy', F:'fire', Y:'backslash', G:'heavy', L:'spark', M:'arrow', U:'meteor',
  V:'pursuit', Z:'heavy', T:'ward', C:'ward',
}

/** 双咬和双斩共用行动编号，按怪物形象和实际段号分开表现。 */
export function foeCue(art:string, action:string, part=1):SoundCue {
  if (action==='D') return art==='hound' ? 'bite' : part===1 ? 'slash' : 'backslash'
  return special[action] ?? normal[art] ?? 'slash'
}
