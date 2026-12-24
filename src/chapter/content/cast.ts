import { apprenticeship, chats, deskPrompts, eventDialogue, storyEvents, type Exchange } from './dialogue'
import { jobs } from './jobs'

export { apprenticeship, deskPrompts }

// 仅用于补录清单筛选。首期正式配音按完整事件和录音定位表绑定，不受这份名单限制。
export const voiceCast = ['你', '贝蒂', '小穗', ...jobs.map(job=>job.mentor)]
export function castMember(speaker:string) {
  const role=speaker==='小时候的你'?'你':speaker
  return voiceCast.includes(role) ? role : undefined
}

/** 原句在场景、动画及案卷里共用。每个事件是一组，跨数个剧情段号时保留各自的行号。 */
export function recordingGroups() {
  const groups=storyEvents.map(event=>eventDialogue(event))
  for (const part of [...deskPrompts,...apprenticeship]) groups.push([part])
  return groups
}

type Line=Exchange['lines'][number]
/** 按本章事件的实际顺序选出能连续接戏的原句，供游戏与台本共用。 */
export function selectedScenes() {
  const groups:Line[][]=[]
  function collect(lines:Line[],main=false) {
    let run:Line[]=[]
    function finish() {
      if (new Set(run.map(l=>castMember(l.speaker))).size>=2) groups.push(run)
      run=[]
    }
    for (const line of lines) {
      if (!line.textOnly && castMember(line.speaker)) run.push(line)
      else if (main) finish()
      else return // 支线有其他角色开口，整段只显示文字。
    }
    finish()
  }
  for (const event of storyEvents) {
    const parts=eventDialogue(event)
    // 主线一次触发可能跨多个段号，中间不切断对戏。
    if (/^\d/.test(parts[0].cue)) collect(parts.flatMap(part=>part.lines),true)
    else for (const part of parts) collect(part.lines)
  }
  for (const page of Object.values(chats)) {
    for (const part of page.exchanges) collect(part.lines)
  }
  for (const part of apprenticeship) collect(part.lines)
  return groups
}
