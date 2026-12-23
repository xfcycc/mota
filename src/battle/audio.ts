import { ref } from 'vue'
import { createBattleSound, type FieldCue } from './sound'

const key = 'ember-battle-sfx'
export const sound = createBattleSound()
export const audible = ref(true)
export const volume = ref(72)
try {
  const saved=localStorage.getItem(key+'-volume')
  if (saved!==null && +saved>=0 && +saved<=100) volume.value=+saved
} catch { /* 使用会话音量 */ }
sound.level(volume.value/100)

export function adjustVolume(event:Event) {
  volume.value=(event.target as HTMLInputElement).valueAsNumber
  sound.level(volume.value/100)
  try { localStorage.setItem(key+'-volume',String(volume.value)) } catch { /* 使用会话音量 */ }
}
if (typeof document!=='undefined') {
  document.addEventListener('visibilitychange',()=>{if (document.hidden) sound.stop()})
}
try { audible.value = localStorage.getItem(key) !== 'off' } catch { /* 无存储时仅记住本页选择 */ }

/** 在首次游戏手势中唤醒，延迟到达的目标和战斗共用同一条音频通道。 */
export function unlockBattleAudio() {
  if (audible.value) sound.unlock()
}

export function fieldSound(cue:FieldCue) {
  if (audible.value && (typeof document==='undefined' || !document.hidden)) sound.field(cue)
}

export function toggleAudio() {
  audible.value = !audible.value
  if (audible.value) { unlockBattleAudio(); fieldSound('talk') }
  else sound.stop()
  try { localStorage.setItem(key, audible.value ? 'on' : 'off') } catch { /* 同上 */ }
}
