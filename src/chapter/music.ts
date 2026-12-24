import { computed, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { sound } from '../battle/audio'
import { score, throne, type RoyalCue } from '../battle/royalMusic'
import type { Scene } from './content/tower'
import type { Preferences } from './model'
import windmill from './town-of-windmill.mp3?url'
import rolent from './rolent.mp3?url'
import prontera from './prontera.mp3?url'
import plains from './gaur-plains-night.mp3?url'
import greenpath from './greenpath.mp3?url'
import mantisLords from './mantis-lords.mp3?url'

type Song={title:string;url:string;rotate?:boolean}
const town:Song[]=[
  {title:'Town of Windmill · a_hisa',url:windmill,rotate:true},
  {title:'地方都市洛连特 · 空之轨迹',url:rolent,rotate:true},
  {title:'Theme of Prontera · 仙境传说',url:prontera,rotate:true},
]
const field:Song={title:'Gaur Plains (Night)',url:plains}
const depths:Song={title:'Greenpath',url:greenpath}
const ruins:Song={title:'Mantis Lords',url:mantisLords}

/** 主城建筑共用歌单。仅十楼按演出选择乐段，其他楼层沿用地图和播放位置。 */
export function useChapterMusic(prefs:Preferences,scene:Ref<Scene>,speaking:Ref<boolean>,
  cue:Ref<RoyalCue|undefined>,paused:Ref<boolean>) {
  const townIndex=ref(0)
  const song=computed(()=>{
    const floor=scene.value.floor
    if (floor===1) return town[townIndex.value]
    if (floor<=5) return field
    if (floor<=8) return depths
    return floor===9 ? ruins : throne
  })
  const volume=()=>prefs.music && !paused.value ? prefs.musicVolume : 0
  const syncMusic=useMusicPlayer(()=>song.value,volume,speaking,()=>cue.value,()=>{
    townIndex.value=(townIndex.value+1)%town.length
  })
  return {syncMusic,musicTitle:computed(()=>song.value.title)}
}

/** 实战和演出预览共用同一套播放规则。只加载当前曲目，长曲按需定位。 */
export function useMusicPlayer(song:()=>Song|undefined,volume:()=>number,speaking:Ref<boolean>,
  direction:()=>RoyalCue|undefined,next?:()=>void) {
  const positions=new Map<Song,number>()
  let current:Song|undefined
  let part:RoyalCue['part']|undefined
  let track:HTMLAudioElement|undefined
  let gain:GainNode|undefined
  let fadeTimer=0

  function fadeTo(level:number,seconds:number) {
    if (!gain) {
      if (track) track.volume=level
      return
    }
    const now=gain.context.currentTime, param=gain.gain
    const from=param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(from,now)
    param.linearRampToValueAtTime(level,now+seconds)
  }

  function mix() {
    if (fadeTimer || !track || track.paused) return
    const cue=direction()
    // 字幕与配音取更低的增益，不重复压低。最后一句先静音，击碎母版后再留两秒。
    const scale=Math.min(cue ? cue.level/30 : 1,speaking.value ? .32 : 1)
    const level=volume()/100*scale
    if (!cue && gain) {
      gain.gain.setTargetAtTime(level,gain.context.currentTime,speaking.value ? .04 : .22)
      return
    }
    const seconds=scale===0 ? .12 : speaking.value ? .08 : cue===score.aftermath ? .8 : .35
    fadeTo(level,seconds)
  }

  function cancelFade() {
    window.clearTimeout(fadeTimer)
    fadeTimer=0
  }

  /** 变段前先收掉旧段，跳过、切图或暂停时取消未完成的定位。 */
  function seek(to:RoyalCue['part'],delay:number) {
    cancelFade()
    function land() {
      fadeTimer=0
      if (!track || direction()?.part!==to) return
      part=to
      track.currentTime=part.start
      mix()
    }
    fadeTo(0,delay)
    if (delay) fadeTimer=window.setTimeout(land,delay*1000)
    else land()
  }

  function checkBoundary() {
    if (!track || track.paused || !part || fadeTimer) return
    // timeupdate 间隔约 250ms，预留尾音，避免玩家在战前准备时提前听到战斗段。
    if (track.currentTime<part.end-.4) return
    if (part.hold) track.pause()
    else seek(part,.13)
  }

  function syncMusic() {
    const selected=song()
    if (!selected || !volume() || document.hidden) {
      cancelFade()
      track?.pause()
      if (!selected) part=undefined
      return
    }
    if (!track) {
      track=new Audio()
      track.onended=()=>{ if (current?.rotate) next?.() }
      track.ontimeupdate=checkBoundary
      // 远程曲目需在设置 src 前启用跨域读取，Web Audio 才能取得音频数据。
      if (selected.url.startsWith('https://')) track.crossOrigin='anonymous'
      const ctx=sound.unlock()
      if (ctx) {
        gain=ctx.createGain()
        gain.gain.value=0
        ctx.createMediaElementSource(track).connect(gain).connect(ctx.destination)
      }
    }
    if (current!==selected) {
      cancelFade()
      if (current && current!==throne) positions.set(current,track.ended ? 0 : track.currentTime)
      current=selected
      part=undefined
      track.loop=!current.rotate
      track.src=current.url
      track.currentTime=positions.get(current)??0
    }
    if (gain && gain.context.state!=='running') sound.unlock()
    const target=direction()?.part
    if (target && part!==target) {
      const transition=part && !track.paused && !target.hold && !part.hold
      seek(target,transition ? .22 : 0)
    }
    if (part?.hold && part===target && track.currentTime>=part.end-.4) return
    if (track.paused) void track.play().catch(()=>{ /* 浏览器限制播放时等下一次点击 */ })
    mix()
  }

  function visibilityChanged() {
    if (track) syncMusic()
  }
  watch([song,volume,direction],syncMusic,{flush:'post'})
  watch(speaking,mix)
  document.addEventListener('visibilitychange',visibilityChanged)
  onBeforeUnmount(()=>{
    document.removeEventListener('visibilitychange',visibilityChanged)
    cancelFade()
    if (track) {
      track.onended=track.ontimeupdate=null
      track.pause()
    }
    gain?.disconnect()
  })
  return syncMusic
}
