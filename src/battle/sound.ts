import kitUrl from './ember.wav?url'
import type { Skill } from '../chapter/model'

export type SoundCue =
  | 'slash' | 'backslash' | 'thrust' | 'heavy' | 'pursuit' | 'guard' | 'counter' | 'bash'
  | 'hit' | 'bite' | 'arrow' | 'fire' | 'spark' | 'bolt' | 'frost' | 'meteor' | 'holy' | 'judgment' | 'charge'
  | 'buff' | 'heal' | 'ward' | 'curse' | 'dodge' | 'break' | 'wolf' | 'victory'

export type FieldCue = 'tap'|'step'|'talk'|'enter'|'ascend'|'descend'|'unlock'|'lever'|
  'coin'|'key'|'take'|'chest'|'drink'|'chapter'|'note'|'book'|'gear'|'card'|'save'|'hurt'|'blocked'|'clear'|'defeat'

type Options = { side?: 'hero' | 'foe'; critical?:boolean; speed?:number; part?:number; label?:string; job?:number;skill?:Skill }

// 单个声库按毫秒标注起点和长度，切片间保留静音。定位不受输出设备采样率影响。
const samples={
  tap:[0,143],leaf:[223,690],key:[993,205],bottle:[1278,610],treasure:[1968,726],
  sole:[2774,163],boot:[3017,190],air:[3287,510],slash:[3877,545],hit:[4502,317],
  bash:[4899,594],crack:[5573,419],slam:[6072,516],parry:[6668,852],counter:[7600,769],
  snap:[8449,203],fang:[8732,410],slime:[9222,401],spark:[9703,979],heal:[10762,1250],
  ward:[12092,1101],meteor:[13273,1334],hex:[14687,1115],relic:[15882,1267],
  judge:[17229,1059],win:[18368,1310],
} as const
type Sample=keyof typeof samples
type Clip=[sample:Sample,gain:number,rate?:number]
const royalClips={
  iron:['bash',.61,.72],draw:['slash',.58,.75],land:['slam',.76,.64],
  fracture:['crack',.49,.72],break:['crack',.75,.94],steel:['counter',.62,1.1],
  fall:['bash',.46,.81],rising:['ward',.59,.61],burst:['meteor',.7,.82],oath:['relic',.44,.72],
  coin:['key',.36,1.05],
} satisfies Record<string,Clip>
export type RoyalSound=keyof typeof royalClips|'bell'|'echo'
const strikes:Record<SoundCue,Clip>={
  slash:['slash',.55,1.12],backslash:['slash',.49,1.29],thrust:['hit',.65,1.15],
  heavy:['slam',.72,.87],pursuit:['slash',.53,1.44],guard:['parry',.6],counter:['counter',.91],
  bash:['bash',.81],hit:['slime',.55],bite:['fang',.58],arrow:['snap',.68,.78],
  fire:['air',.58,.83],spark:['crack',.55,1.25],bolt:['spark',.45,1.34],
  frost:['ward',.55,1.15],meteor:['meteor',.88],holy:['judge',.57,1.29],judgment:['judge',.69],
  charge:['ward',.46,.82],buff:['heal',.51,1.3],heal:['heal',.63,1.05],ward:['ward',.51,1.15],
  curse:['hex',.62],dodge:['air',.36,1.7],break:['crack',.64,.91],wolf:['fang',.62,.86],victory:['win',.75],
}
const fieldClips:Record<FieldCue,Clip>={
  tap:['tap',.2],step:['sole',.25],talk:['leaf',.15,1.7],enter:['air',.31],ascend:['spark',.39,1.12],
  descend:['air',.39,.87],unlock:['key',.52,.87],lever:['counter',.5,.82],coin:['treasure',.51,1.25],
  key:['key',.56,1.11],take:['tap',.35,.82],chest:['treasure',.58,.97],drink:['bottle',.53],
  chapter:['air',.43,.58],note:['leaf',.32,1.19],
  book:['leaf',.37],gear:['crack',.45,1.07],card:['relic',.57],save:['key',.44,1.32],
  hurt:['hit',.48,.72],blocked:['boot',.42,.78],clear:['win',.44,1.48],defeat:['hex',.38,.79],
}

// 同为增益的脚步、咏唱和战吼各用不同的主音；闪避和格挡仍然优先。
function skillClip(cue:SoundCue,{job,skill,label}:Options):Clip {
  if (cue==='guard'||cue==='dodge') return strikes[cue]
  if (label==='金羽钱袋') return ['snap',.53,1.16]
  if (label==='折光棱镜') return ['spark',.58,1.55]
  if (job===0 && skill==='B') return ['air',.53,1.25]
  if (job===1 && skill==='D') return ['treasure',.48,1.36]
  if (job===1 && skill==='C') return ['spark',.47,.96]
  if (job===2 && skill==='D') return ['relic',.52,1.27]
  if (job===2 && skill==='C') return ['heal',.64,.88]
  if (job===3 && skill==='A') return ['bash',.56,.86]
  if (job===3 && skill==='D') return ['slam',.65,.67]
  if (job===3 && skill==='Y') return ['parry',.53,1.19]
  return strikes[cue]
}

function createMixer(ctx:AudioContext) {
  const master=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-9
  limiter.ratio.value=10
  limiter.knee.value=4
  limiter.attack.value=.003
  limiter.release.value=.11
  master.connect(limiter).connect(ctx.destination)
  const active=new Map<AudioScheduledSourceNode,GainNode>()
  let data:AudioBuffer|undefined
  let loading:Promise<void>|undefined, epoch=0, lastStep=-1, left=false, lastImpact=-1
  /** 离线版与网页共用同一份 WAV。首个手势解码期间只保留仍在时限内的提示。 */
  function load() {
    if (!loading) loading=fetch(kitUrl).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
      .then(buffer=>{data=buffer}).catch(()=>{loading=undefined})
    return loading
  }
  function voice([name,gain,rate=1]:Clip,pan=0,delay=0,limit=2) {
    const playAt=ctx.currentTime+delay, token=epoch
    function play() {
      if (!data || ctx.state!=='running' || epoch!==token || ctx.currentTime-playAt>.15 || document.hidden) return
      const [offset,ms]=samples[name]
      const at=Math.max(ctx.currentTime,playAt), duration=Math.min(limit,ms/1000/rate)
      const src=ctx.createBufferSource(),env=ctx.createGain()
      src.buffer=data
      src.playbackRate.value=rate
      env.gain.setValueAtTime(gain,at)
      env.gain.setValueAtTime(gain,at+duration*.67)
      env.gain.linearRampToValueAtTime(0,at+duration)
      if (ctx.createStereoPanner) {
        const panner=ctx.createStereoPanner()
        panner.pan.value=pan
        src.connect(env).connect(panner).connect(master)
      } else src.connect(env).connect(master)
      active.set(src,env)
      src.onended=()=>{active.delete(src);src.disconnect();env.disconnect()}
      src.start(at,offset/1000,duration*rate)
    }
    if (data && ctx.state==='running') play()
    else void load().then(play)
  }

  /** 铜铃的余音接到游戏音效总线，暂停、静音和跳过都能截断。 */
  function royal(cue:RoyalSound) {
    if (cue==='bell'||cue==='echo') {
      const at=ctx.currentTime
      for (const [ratio,strength,decay] of [[1,.115,2.1],[2.01,.058,1.38],[2.73,.042,1.06],[4.16,.02,.68]]) {
        const partial=ctx.createOscillator(),env=ctx.createGain()
        partial.frequency.value=293.66*ratio
        env.gain.setValueAtTime(0,at)
        env.gain.linearRampToValueAtTime(strength*(cue==='echo'?.42:1),at+.009)
        env.gain.exponentialRampToValueAtTime(.0001,at+decay)
        partial.connect(env).connect(master)
        active.set(partial,env)
        partial.onended=()=>{active.delete(partial);partial.disconnect();env.disconnect()}
        partial.start(at)
        partial.stop(at+decay)
      }
      return
    }
    voice(royalClips[cue],.1)
    if (cue==='break') {
      voice(['slam',.54,.74])
      voice(['parry',.34,1.36],-.37,.06)
    }
    if (cue==='burst') voice(['judge',.41,.67],0,.04)
    if (cue==='fall') voice(['key',.28,.65],-.26,.13)
    if (cue==='coin') {
      // 沿用金属轻响，位置和间隔对应金币弹向小穗的两次落地。
      voice(['key',.24,1.05],.23,.49)
      voice(['key',.13,1.05],.31,.74)
    }
  }
  function field(cue:FieldCue) {
    if (cue==='step') {
      if (ctx.currentTime-lastStep<.146) return
      lastStep=ctx.currentTime
      left=!left
      voice([left?'sole':'boot',.18],left?-.09:.09)
      return
    }
    voice(fieldClips[cue])
    if (cue==='chapter') {
      voice(['slam',.31,.62],0,.28)
      voice(['ward',.38,.57],0,.45)
    }
    if (cue==='note') voice(['spark',.17,1.36],.14,.21,.52)
    if (cue==='chest' || cue==='unlock') voice(['spark',.29,1.13],0,.12,.55)
  }
  function finisher(speed:number) {
    const pace=Math.sqrt(speed)
    voice(['air',.4,1.28],-.35,0,.38/pace)
    voice(['parry',.33,.88],.12,.1/pace,.76/pace)
  }
  function windup(cue:SoundCue,ms:number,{side,part=1}:Options={}) {
    if (ms<115 || part>1) return
    const lead=ms/1000
    const pan=side==='foe'?.18:-.18
    if (cue==='meteor' || cue==='judgment' || cue==='heavy' || cue==='break') {
      voice(['air',.31,1.26],pan,0,lead+.035)
    } else if (cue==='slash' || cue==='thrust' || cue==='counter' || cue==='arrow') {
      voice(['air',.19,1.84],pan,Math.max(0,lead-.22),.22)
    }
  }
  /** 倍速连击仍保留每次落点；相邻声音减轻、收短，最后一刀和暴击另加重音。 */
  function play(cue:SoundCue,options:Options={}) {
    const {side,critical,speed=1,part=1,job,skill}=options
    const rapid=ctx.currentTime-lastImpact<.13
    lastImpact=ctx.currentTime
    const pan=cue==='victory'?0:side==='foe'?-.16:.16
    const [name,gain,rate=1]=skillClip(cue,options)
    const final=job===0 && skill==='X' && part===12
    const volume=gain*(rapid && !final?.63:1)
    const tail=cue==='victory'?1.3:rapid && !final?.15:1.2/Math.sqrt(speed)
    voice([name,volume,rate*(part%2?1:.96)],pan,0,tail)
    if (critical || final || ['judgment','break','heavy','counter','fire'].includes(cue)) voice(['bash',rapid?.22:.4,final?.81:1.14],pan,0,.36)
    else if (cue==='slash'||cue==='backslash'||cue==='thrust') voice(['hit',rapid?.18:.26,1.05],pan,0,.155)
    if (cue==='ward'||cue==='holy'||cue==='meteor'||cue==='buff') voice(['relic',.22,1.37],pan,.025,.58)
  }
  function stop() {
    epoch++
    for(const [src,env] of active) {
      env.gain.cancelScheduledValues(ctx.currentTime)
      env.gain.setTargetAtTime(0,ctx.currentTime,.004)
      src.stop(ctx.currentTime+.025)
    }
    active.clear()
    lastImpact=-1
  }
  return {ctx,master,load,finisher,windup,play,field,royal,stop}
}

/** 只在用户手势中启动音频设备。音频不可用时不影响探索和战斗。 */
export function createBattleSound() {
  let mixer:ReturnType<typeof createMixer>|undefined
  let volume=.72
  function unlock() {
    if (typeof window==='undefined') return
    const Audio=window.AudioContext??(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
    if (!Audio) return
    try {
      if (!mixer || mixer.ctx.state==='closed') {
        mixer=createMixer(new Audio())
        mixer.master.gain.value=volume
        void mixer.load()
      }
      if (mixer.ctx.state!=='running') void mixer.ctx.resume().catch(()=>{})
      return mixer.ctx
    } catch { /* 设备不可用，下一次手势允许重试。 */ }
  }
  return {
    unlock,
    level(value:number) {
      volume=value
      if (mixer) mixer.master.gain.setTargetAtTime(value,mixer.ctx.currentTime,.012)
    },
    field(cue:FieldCue) { mixer?.field(cue) },
    royal(cue:RoyalSound) { mixer?.royal(cue) },
    finisher(speed:number) { mixer?.finisher(speed) },
    windup(cue:SoundCue,ms:number,opts?:Options) { mixer?.windup(cue,ms,opts) },
    play(cue:SoundCue,opts?:Options) { mixer?.play(cue,opts) },
    stop() { mixer?.stop() },
    dispose() { mixer?.stop();void mixer?.ctx.close().catch(()=>{});mixer=undefined },
  }
}
