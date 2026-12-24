import type { SoundCue } from './sound'
import type { Skill } from '../chapter/model'

export type Side = 'hero' | 'foe'
/** 一段已经结算的动作。格挡和闪避修饰来招，反击和追击各占一段。 */
export interface Beat {
  side: Side
  cue: SoundCue
  label: string
  /** 实际消耗冷却的技能。双重施法保留 X，弹道由 cue 决定。 */
  skill?: Skill
  part?: number
  damage?: number
  healed?: number
  /** 同一落点的吸血或受击回血，不打断连招。 */
  recovered?: number
  shield?: number
  absorbed?: number
  charge?: number
  critical?: boolean
  guarded?: boolean
  missed?: boolean
}

export const opposite = (side: Side) => side === 'hero' ? 'foe' : 'hero'
export const selfCast = (cue: SoundCue) => ['charge','buff','heal','ward','victory'].includes(cue)
export const forceful = (cue: SoundCue) => ['heavy','counter','pursuit','judgment','meteor','break'].includes(cue)
export const melee = (cue: SoundCue) => ['slash','backslash','thrust','heavy','counter','pursuit','break','hit','bite','bash'].includes(cue)
export const impactCue = (b: Beat) => b.missed ? 'dodge' : b.guarded ? 'guard' : b.cue
export const target = (b: Beat) => selfCast(b.cue) ? b.side : opposite(b.side)

/** 一个动作可以有多次落点。相邻刀之间不回原位，反击则留足听清格挡声的时间。 */
export function sequence(beats: Beat[]) {
  let time = 0
  return beats.map((beat, i) => {
    const { cue, part } = beat
    const next = beats[i + 1]
    const chained = (part ?? 1) > 1 && beats[i-1]?.side === beat.side
    const chainNext = (next?.part ?? 1) > 1 && next.side === beat.side
    const special = forceful(cue) || beat.critical
    const counterNext = next?.cue==='counter' && beat.guarded
    const keepShield = cue==='ward' && next?.side==='foe' && next.guarded
    const raised = beat.guarded && beats[i-1]?.cue==='ward' && beats[i-1].side==='hero'
    const rapid=beat.side==='hero' && (chained || chainNext)
    const lead = cue==='counter' ? 210 : chained ? (rapid?102:145) : cue==='pursuit' ? 170
      : cue==='meteor' || cue==='charge' ? 385 : beat.guarded ? 265
        : beat.side==='foe' ? (special?235:160) : melee(cue) ? (special?275:215) : 345
    const hold = beat.guarded ? 72 : special ? 68 : 40
    const tail = chainNext ? (rapid?94:124) : counterNext ? 210
      : next?.cue === 'pursuit' || next?.cue === 'wolf' ? 174 : special ? 360 : 280
    const start = time
    const hit = start + lead
    time = hit + tail
    return { beat, start, hit, end: time, hold, chained, chainNext, counterNext, keepShield, raised }
  })
}
export type Moment = ReturnType<typeof sequence>[number]
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const easeOut = (x: number) => 1 - (1 - clamp(x)) ** 3
export const gap = 216

/** 两边共用向前为正的动作坐标。停刀时冻结冲刺，刀光和碎屑继续运动。 */
export function pose(m: Moment, now: number, side: Side) {
  const { beat, start, hit, hold, end, chained, chainNext } = m
  const { cue } = beat
  const wind = clamp((now-start)/(hit-start))
  const elapsed = now-hit
  const recover = clamp((elapsed-hold)/(end-hit-hold))
  const heavy = forceful(cue) || beat.critical
  let x=0, y=0, tilt=0, flash=0, frame=0
  if (side === beat.side) {
    if (melee(cue)) {
      const prep = Math.sin(Math.PI * clamp(wind/.54))
      const rush = clamp((wind-.33)/.67) ** 2
      const back = recover*recover*(3-2*recover)
      const reach = cue==='pursuit' ? 149 : cue==='thrust' ? 142 : cue==='bash' || cue==='hit' ? 129 : 115
      x = (chained ? 92 : 0)*(1-rush) - prep*(heavy?15:8) + reach*rush*(1-back) + (chainNext?92:0)*back
      y = -Math.sin(Math.PI*wind)*(heavy?18:9) - Math.sin(Math.PI*recover)*(chainNext?3:8)
      tilt = -prep*10 + (cue==='backslash'?-7:heavy?14:9)*rush*(1-back)
      frame = wind < .55 ? 1 : recover < .55 ? 3 : 1
    } else {
      const lift = Math.sin(Math.PI * clamp((now-start)/(end-start)))
      y = -lift * (selfCast(cue)?9:5)
      x = selfCast(cue) ? 0 : 9*lift
      tilt = wind<.7 ? -6*lift : 5*lift
      frame = selfCast(cue) ? 2 : wind < .45 ? 1 : 3
    }
  } else if (beat.missed) {
    const dodge = Math.sin(Math.PI * clamp((now-start)/(end-start)))
    x = -34*dodge
    y = -14*dodge
    tilt = -12*dodge
    frame = 1
  } else if (!selfCast(cue) && elapsed>=0) {
    const recoil = (1-easeOut(recover)) * (beat.guarded?5:heavy?24:13)
    x = -recoil
    y = -recoil*(beat.guarded?0:.35)
    tilt = -recoil*.52
    flash = (1-clamp(elapsed/115)) * (beat.guarded?.6:1.5)
    if (beat.guarded) frame=1
  }
  return { x, y, tilt, flash, frame }
}
