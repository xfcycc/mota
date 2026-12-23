import { jobs } from './content/jobs'
import { preferences, tour, whereabouts } from './content/outings'
import { recordStory, eventDialogue, type Exchange } from './content/dialogue'
import { jobIcon } from './icons'
import type { Job, Run } from './model'
import { phrase, type Present } from './conversation'

/** 便笺只记偏好，故事中的回应和人物去向沿用公会的同一份资料。 */
export function reception(g:Run,present:Present,opening:Exchange[],save:()=>void,leave:()=>void,close:()=>void) {
  function recommend(j:Job) {
    g.preference=j
    recordStory(g,'betty.'+j)
    g.lastMessage='贝蒂把写着「'+jobs[j].mentor+'」的便笺塞进了你手里。'
    save()
    note(j,eventDialogue('betty.'+j))
  }
  function note(j:Job,lines:Exchange[]) {
    present(lines,{
      leave:close,
      note:tour(g)[j].where,
      choices:g.scene==='hall' ? [
        {label:'换个偏好',action:()=>choose([])},
        {label:'出门找人',primary:true,action:leave},
      ]:[{label:'收好便笺',primary:true,action:close}],
    })
  }
  function choose(before:Exchange[]) {
    const prompt=g.preference===null?'来，糖给你。今天请来的四位老师，全跑出去逛停战节了。要是明天就去冒险，你最想学会哪一手？'
      :'改主意啦？没事，我小时候一上午换了五次。第五次我想当龙。来，这次想学点什么？'
    present([...before,phrase('贝蒂',prompt,'clerk','笑')],{
      leave:close,
      note:'先听推荐，拜师时再定职业',
      choices:preferences.map((option,j)=>({
        label:option.wish,icon:jobIcon(j),hint:jobs[j].title+' · '+jobs[j].style,action:()=>recommend(j as Job),
      })),
    })
  }
  if (g.preference===null) choose(opening)
  else note(g.preference,[...opening,phrase('贝蒂',preferences[g.preference].look+'。认准啦！')])
}

/** 初次认错可以直接问路，也可以听完这位导师的自荐，再决定是否拜师。 */
export function mistaken(g:Run,j:Job,present:Present,opening:Exchange[],save:()=>void,listen:()=>void,close:()=>void) {
  const wanted=g.preference!
  const clue=whereabouts(g,wanted)
  function goOn() {
    const words=[
      '没事，'+clue+'。碰见了帮我问问，组队还缺人吗？',
      '不用道歉，'+clue+'。万一又认错了，请务必回来告诉我后续。',
      '好啦好啦，女神原谅你了！'+clue+'。下次可得记住我的名字哦！',
      '无妨。'+clue+'。路上小心，烤串的签子不要朝着人。',
    ][j]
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
