import { computed, onBeforeUnmount, ref, shallowRef, toRaw, watch } from 'vue'
import { sound } from '../battle/audio'
import type { Exchange } from './content/dialogue'
import type { Preferences } from './model'
import { recordingGroups } from './content/cast'
import first from './voice/first/manifest.json'
import second from './voice/second/manifest.json'

type Line = Exchange['lines'][number]
export type VoiceLine = Line & {source?:Line}
export const narration=(words:string):VoiceLine=>({speaker:'旁白',words})
const files=import.meta.env.MODE==='casefilm'
  ? import.meta.glob<string>('./voice/first/109*.mp3',{eager:true,query:'?url',import:'default'})
  : import.meta.glob<string>(['./voice/first/*.mp3','./voice/second/*.mp3'],{eager:true,query:'?url',import:'default'})
const scripts:Record<string,Record<string,string[]>>=import.meta.env.MODE==='casefilm' ? {first} : {first,second}
// 既检查录制定位，也核对原说话人与字幕。某句改稿或缺音时整组保留文字，避免只剩单边对话。
const ready=new WeakMap<Line,string>()
for (const group of recordingGroups()) {
  const takes=group.flatMap(part=>part.lines.map((line,index)=>{
    const id=part.cue+'.'+(index+1)
    const pack=scripts.first[id]?'first':'second'
    const row=scripts[pack]?.[id]
    const url=row?.[0]===line.speaker && row[1]===line.words ? files['./voice/'+pack+'/'+id+'.mp3'] : undefined
    return {line,url}
  }))
  if (takes.every(t=>t.url)) for (const {line,url} of takes) ready.set(line,url!)
}
const clip=(line:VoiceLine)=>line.textOnly ? undefined : ready.get(toRaw(line.source??line))
export const recorded=(line:VoiceLine)=>!!clip(line)

/** 全章共用一个人声通道。翻页、跳过和切场同时取消尚未完成的加载和解码。 */
export function createVoice(prefs:Pick<Preferences,'voice'|'voiceVolume'>) {
  const hidden=ref(document.hidden)
  const enabled=computed(()=>prefs.voice && prefs.voiceVolume>0)
  const current=shallowRef<VoiceLine>()
  const finished=shallowRef<VoiceLine>()
  const busy=computed(()=>!!current.value)
  const duration=ref(0)
  let request:AbortController|undefined
  let source:AudioBufferSourceNode|undefined
  let gain:GainNode|undefined
  let held=false,position=0,started=0
  let launch:(()=>void)|undefined

  // 录音省略自定义署名，显示层仍用原句及本局姓名。
  function caption(line:VoiceLine) {
    return line.words
  }

  function detach() {
    if (source) {
      source.onended=null
      source.stop()
      source.disconnect()
      source=undefined
    }
  }

  /** 十楼暂停镜头时只停人声节点，续播复用已解码缓冲和句内位置。 */
  function hold(value:boolean) {
    if (!current.value || held===value) return
    held=value
    if (held) {
      if (source) position+=source.context.currentTime-started
      detach()
    } else launch?.()
  }

  function stop() {
    request?.abort()
    request=undefined
    detach()
    launch=undefined
    position=0
    held=false
    duration.value=0
    current.value=undefined
    finished.value=undefined
  }

  async function play(line:VoiceLine, ...following:VoiceLine[]) {
    stop()
    const url=clip(line)
    if (!url || !enabled.value || hidden.value) return
    const ctx=sound.unlock()
    if (!ctx) return
    const task=new AbortController()
    request=task
    current.value=line
    try {
      const response=await fetch(url,{signal:task.signal})
      const data=await ctx.decodeAudioData(await response.arrayBuffer())
      if (task.signal.aborted) return
      if (ctx.state!=='running' && !held) { stop();return }
      if (!gain || gain.context!==ctx) {
        gain=ctx.createGain()
        gain.connect(ctx.destination)
      }
      const output=gain
      duration.value=data.duration
      launch=()=>{
        if (ctx.state!=='running') sound.unlock()
        output.gain.value=prefs.voiceVolume/100
        const node=ctx.createBufferSource()
        source=node
        node.buffer=data
        node.connect(output)
        node.onended=()=>{
          if (task.signal.aborted || source!==node) return
          node.disconnect()
          source=undefined
          request=undefined
          launch=undefined
          current.value=undefined
          finished.value=line
          if (following.length) void play(following[0],...following.slice(1))
        }
        started=ctx.currentTime
        node.start(0,Math.min(position,data.duration))
      }
      if (!held) launch()
    } catch (error) {
      if (task.signal.aborted) return
      stop()
      console.warn('配音加载失败，继续显示字幕',line.speaker,error)
    }
  }

  function visibility() {
    hidden.value=document.hidden
    // 十楼会同步挂起正在播放的句子。镜头留白时保留已播完的标记，恢复后才不会重播。
    if (hidden.value && current.value && !held) stop()
  }
  watch(enabled,on=>{if (!on) stop()})
  document.addEventListener('visibilitychange',visibility)
  onBeforeUnmount(()=>{
    document.removeEventListener('visibilitychange',visibility)
    stop()
    gain?.disconnect()
  })
  return {play,stop,hold,caption,current,finished,busy,duration,hidden,enabled}
}
