import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { sound } from '../battle/audio'
import type { Exchange } from './content/dialogue'
import type { Preferences } from './model'
import { voiceLines } from './voice/lines'
import { remainingLines } from './voice/remaining'

export type VoiceLine = Exchange['lines'][number]
export const narration=(words:string):VoiceLine=>({speaker:'旁白',words})
const files=import.meta.glob<string>('./voice/*.mp3',{eager:true,query:'?url',import:'default'})
// 用原文匹配，避免改稿或插入新句后把后面的声音串到别处。
const clips=new Map([...voiceLines,...remainingLines].map(([id,speaker,words,,take])=>
  [speaker+'　'+words,{url:files['./voice/'+id+'.mp3'],take}] as const))
// 调查与场景过场显示物件名，同一段旁白也可在剧情回顾中播放。
const clip=(line:VoiceLine)=>clips.get(line.speaker+'　'+line.words)??clips.get('旁白　'+line.words)
export const recorded=(line:VoiceLine)=>!!clip(line)?.url

/** 全章共用一个人声通道。翻页、跳过和切场同时取消尚未完成的加载和解码。 */
export function createVoice(prefs:Preferences) {
  const hidden=ref(document.hidden)
  const enabled=computed(()=>prefs.voice && prefs.voiceVolume>0)
  const current=shallowRef<VoiceLine>()
  const finished=shallowRef<VoiceLine>()
  const busy=computed(()=>!!current.value)
  let request:AbortController|undefined
  let source:AudioBufferSourceNode|undefined
  let gain:GainNode|undefined

  function caption(line:VoiceLine) {
    return enabled.value ? clip(line)?.take??line.words : line.words
  }

  function stop() {
    request?.abort()
    request=undefined
    if (source) {
      source.onended=null
      source.stop()
      source.disconnect()
      source=undefined
    }
    current.value=undefined
    finished.value=undefined
  }

  async function play(line:VoiceLine, ...following:VoiceLine[]) {
    stop()
    const url=clip(line)?.url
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
      if (ctx.state!=='running') { stop();return }
      if (!gain || gain.context!==ctx) {
        gain=ctx.createGain()
        gain.connect(ctx.destination)
      }
      gain.gain.value=prefs.voiceVolume/100
      const node=ctx.createBufferSource()
      source=node
      node.buffer=data
      node.connect(gain)
      node.onended=()=>{
        if (task.signal.aborted) return
        node.disconnect()
        source=undefined
        request=undefined
        current.value=undefined
        finished.value=line
        if (following.length) void play(following[0],...following.slice(1))
      }
      node.start()
    } catch (error) {
      if (task.signal.aborted) return
      stop()
      console.warn('配音加载失败，继续显示字幕',line.speaker,error)
    }
  }

  function visibility() {
    hidden.value=document.hidden
    if (hidden.value) stop()
  }
  watch(enabled,on=>{if (!on) stop()})
  document.addEventListener('visibilitychange',visibility)
  onBeforeUnmount(()=>{
    document.removeEventListener('visibilitychange',visibility)
    stop()
    gain?.disconnect()
  })
  return {play,stop,caption,current,finished,busy,hidden,enabled}
}
