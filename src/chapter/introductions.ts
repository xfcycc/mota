import { jobs } from './content/jobs'
import { directionsFrom, preferences, tour, whereabouts } from './content/outings'
import { recordStory, eventDialogue, type Exchange } from './content/dialogue'
import { jobIcon } from './icons'
import type { Job, Run } from './model'
import { phrase, type Present } from './conversation'
import { deskPrompts } from './content/cast'

export const deskQuestions=deskPrompts.map(part=>part.lines[0].words)

/** 便笺只记偏好，故事中的回应和人物去向沿用公会的同一份资料。 */
export function reception(g:Run,present:Present,opening:Exchange[],save:(silent?:boolean)=>void,leave:()=>void,close:()=>void) {
  function note(j:Job,lines:Exchange[]) {
    // 说完推荐再交便笺，避免贝蒂尚未报出名字，地图就标出了导师去向。
    function takeNote(done:()=>void) {
      if (g.preference!==j) {
        g.preference=j
        recordStory(g,'betty.'+j)
        g.lastMessage='贝蒂把写着「'+jobs[j].mentor+'」的便笺塞进了你手里。'
        save()
      }
      done()
    }
    present(lines,{
      leave:()=>takeNote(close),
      note:tour(g)[j].where,
      choices:g.scene==='hall' ? [
        {label:'换个偏好',action:()=>takeNote(()=>choose([]))},
        {label:'出门找人',primary:true,action:()=>takeNote(leave)},
      ]:[{label:'收好便笺',primary:true,action:()=>takeNote(close)}],
    })
  }
  function choose(before:Exchange[]) {
    const prompt=deskPrompts[g.preference===null?0:1]
    present([...before,prompt],{
      leave:close,
      onPrompt:()=>{ if (recordStory(g,prompt.cue).length) save(true) },
      note:'先听推荐，拜师时再定职业',
      choices:preferences.map((option,j)=>({
        label:option.wish,icon:jobIcon(j),hint:jobs[j].title+' · '+jobs[j].style,action:()=>note(j as Job,eventDialogue('betty.'+j)),
      })),
    })
  }
  if (g.preference===null) choose(opening)
  else {
    const [part]=eventDialogue('betty.'+g.preference)
    note(g.preference,[...opening,{...part,lines:part.lines.slice(-1)}])
  }
}

/** 初次认错可以直接问路，也可以听完这位导师的自荐，再决定是否拜师。 */
export function mistaken(g:Run,j:Job,present:Present,opening:Exchange[],save:()=>void,listen:()=>void,close:()=>void) {
  const wanted=g.preference!
  const clue=whereabouts(g,wanted)
  function goOn() {
    const words=directionsFrom(j,clue)
    present([phrase(jobs[j].mentor,words,undefined,'笑')],{done:close})
  }
  function askMore() {
    const lines=recordStory(g,'meet'+j+'.pitch')
    save()
    present(lines,{choices:[
      {label:'继续找'+jobs[wanted].mentor,action:goOn},
      {label:'听听'+jobs[j].title+'怎么练',primary:true,action:listen},
    ]})
  }
  present(opening.length?opening:[phrase(jobs[j].mentor,preferences[j].again)],{choices:[
    {label:opening.length?'抱歉，认错人了':'我再去找找',action:goOn},
    {label:'继续追问',primary:true,action:askMore},
  ]})
}
