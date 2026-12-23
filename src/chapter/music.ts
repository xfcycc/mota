import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { sound } from '../battle/audio'
import type { Scene } from './content/tower'
import type { Preferences } from './model'
import windmill from './town-of-windmill.mp3?url'
import rolent from './rolent.mp3?url'
import prontera from './prontera.mp3?url'
import plains from './gaur-plains-night.mp3?url'
import greenpath from './greenpath.mp3?url'
import mantisLords from './mantis-lords.mp3?url'
import sealedVessel from './sealed-vessel.mp3?url'

type Song={title:string;url:string}
const town:Song[]=[
  {title:'Town of Windmill · a_hisa',url:windmill},
  {title:'地方都市洛连特 · 空之轨迹',url:rolent},
  {title:'Theme of Prontera · 仙境传说',url:prontera},
]
const field:Song={title:'Gaur Plains (Night)',url:plains}
const depths:Song={title:'Greenpath',url:greenpath}
const ruins:Song={title:'Mantis Lords',url:mantisLords}
const throne:Song={title:'Sealed Vessel',url:sealedVessel}

/** 主城建筑共用一份歌单。地图选曲相同时保持播放，战斗不参与选曲。 */
export function useChapterMusic(prefs:Preferences,scene:Ref<Scene>,speaking:Ref<boolean>) {
  const townIndex=ref(0)
  const song=computed(()=>{
    const floor=scene.value.floor
    if (floor===1) return town[townIndex.value]
    if (floor<=5) return field
    if (floor<=8) return depths
    return floor===9 ? ruins : throne
  })
  const positions=new Map<Song,number>()
  let current:Song|undefined
  let track:HTMLAudioElement|undefined
  let gain:GainNode|undefined

  // 人声只改变音乐增益，不改玩家设置，也不重启歌单。
  function mix() {
    const level=prefs.musicVolume/100*(speaking.value ? .32 : 1)
    if (gain) gain.gain.setTargetAtTime(level,gain.context.currentTime,speaking.value ? .04 : .22)
    else if (track) track.volume=level
  }

  function syncMusic() {
    if (!prefs.music || !prefs.musicVolume || document.hidden) {
      track?.pause()
      return
    }
    if (!track) {
      track=new Audio()
      track.onended=()=>{ townIndex.value=(townIndex.value+1)%town.length }
      // 共用音频设备，独立调节音乐增益，兼容不能直接设置媒体音量的手机。
      const ctx=sound.unlock()
      if (ctx) {
        gain=ctx.createGain()
        gain.gain.value=0
        ctx.createMediaElementSource(track).connect(gain).connect(ctx.destination)
      }
    }
    if (current!==song.value) {
      if (current) positions.set(current,track.ended ? 0 : track.currentTime)
      current=song.value
      track.loop=scene.value.floor!==1
      track.src=current.url
      track.currentTime=positions.get(current)??0
    }
    if (gain && gain.context.state!=='running') sound.unlock()
    mix()
    if (track.paused) void track.play().catch(()=>{ /* 浏览器限制播放时等下一次点击 */ })
  }

  function visibilityChanged() {
    if (track) syncMusic()
  }
  watch([song,()=>prefs.music,()=>prefs.musicVolume],syncMusic)
  watch(speaking,mix)
  document.addEventListener('visibilitychange',visibilityChanged)
  onBeforeUnmount(()=>{
    document.removeEventListener('visibilitychange',visibilityChanged)
    if (track) track.onended=null
    track?.pause()
    gain?.disconnect()
  })
  return {syncMusic,musicTitle:computed(()=>song.value.title)}
}
