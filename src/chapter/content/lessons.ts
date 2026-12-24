import { give, has, type ExtraSkill, type Job, type Run } from '../model'
import { extraKeys, jobs, skills } from './jobs'
import { eventDialogue } from './dialogue'
import { whereabouts } from './outings'

type Material='token'|'manualC'|'trace'|'manualD'|'relic'|'manualY'|`case${ExtraSkill}`
type Technique='C'|'D'|'Y'|ExtraSkill
const investigations=['f3.T','f4.M','f5.H','f3.T']

/** 一个职业一套教材。用同一份资料生成地图拾取、背包说明和导师授课内容。 */
export const courses=jobs.map((job,j)=>{
  function lesson(id:Material,site:string,source:string,skill?:Technique) {
    const elective=id.startsWith('case')
    const event=(elective?'elective':'mentor')+j+'.'+id
    const dialogue=eventDialogue(event)[0]
    const name=dialogue.title
    const reward=skill?'习得「'+skills[j][skill].name+'」':'技能点 +1'
    return {id,site,source,icon:event,skill,event,dialogue,name,reward,
      note:source+' · 交给 1F 的'+job.mentor+'，'+reward+'。'}
  }
  return [
    lesson('token','','1F 拜师信物'),
    lesson('manualC','f3.F','3F 岗哨旧教室','C'),
    lesson('trace',investigations[j],job.clue),
    lesson('manualD','f6.S','6F 运货站','D'),
    lesson('relic','f7.J','7F 四格旧物柜'),
    lesson('manualY','f9.S','9F 决战遗址','Y'),
    ...extraKeys.map(k=>lesson(`case${k}`,'','十界奇案',k)),
  ]
})
export type Lesson=typeof courses[number][number]

/** 两种途径共用同一本教材。未取得时只提示已经有机会发现的地方。 */
export function lessonSource(g:Run,item:Lesson) {
  if (item.id.startsWith('case')) {
    const source=g.storyLog.find(id=>id.endsWith('.end') && g.flags[id+'.'+item.id])
    return source?'十界奇案 · '+eventDialogue(source)[0].title:item.source
  }
  const spot=item.id==='manualC'?'南街补灯铺':item.id==='manualD'?'南街渡口':''
  if (!spot) return item.source
  if (g.storyLog.includes(item.id==='manualC'?'knot.shadow':'knot.ferry')) return spot
  if (has(g,item.id) || completed(g,item) || item.id==='manualD' && !g.visited.includes('f4')) return item.source
  return item.source+' 或 '+spot
}

export function lessonAt(job:Job,site:string) {
  return courses[job].find(item=>item.site===site)
}

export function completed(g:Run,item:Lesson) {
  if (item.skill) return !!g.learned[item.skill]
  if (item.id==='token') return g.job!==null && !has(g,'token')
  return item.id==='trace'?!!g.flags.lesson || g.classDone:g.classDone
}

/** 地图只发实物，技能与技能点留到跟师父练习时结算。 */
export function takeMaterial(g:Run,item:Lesson) {
  if (completed(g,item) || has(g,item.id)) return ''
  give(g,item.id)
  return '获得'+item.name+' · '+whereabouts(g,g.job!)
}

/** 老档已调查但尚未找导师的玩家，补入对应信物。已发放的拜师点与已学技能原样保留。 */
export function restoreMaterial(g:Run) {
  if (g.job===null) return
  const trace=courses[g.job].find(item=>item.id==='trace')!
  if (g.flags[trace.site]) takeMaterial(g,trace)
}

/** 没带教材时让师父顺着眼下的事说起下一课。 */
export function teacherHint(j:Job,next:Lesson|undefined,locked:boolean) {
  const title=next?.name
  switch (locked?'trace':next?.id) {
    case 'manualC': return [
      '三楼旧教室找'+title+'。或者去南街看阿栎那盏灯。看正面啊，我画的时候左右换过一次。',
      '三楼旧教室有本'+title+'，南街补灯铺也抄了一份。看字就行，画得没我本人好看。',
      '去三楼找'+title+'！想抄近路？南街补灯铺也有！说好啦，不许往书上抹药。',
      '三楼旧教室留了本'+title+'。阿栎把招式描在灯上了，从南街带回来也行。',
    ][j]
    case 'trace': return [
      '你们查案会拓印吧？三楼守城碑上那两道剑痕，帮我拓一份。',
      '四楼货梯旁有个没画完的法阵。劳您原样描下来，千万别添笔。',
      '五楼救护站有块白布，针脚都松啦。你拿来，我找根针。',
      '去三楼拓一份守城碑上的誓言吧。纸可以折，我看得清。',
    ][j]
    case 'manualD': return [
      '六楼站台有本'+title+'。带回来，我借副重甲给你练手。',
      '六楼那本'+title+'，我抄得急了点。看不懂的地方，咱们一起猜。',
      '六楼有本'+title+'。能不能商量一下，改到天亮以后练啊？',
      '六楼运货站有本'+title+'。听一遍，再试着喊给我听。',
    ][j]
    case 'relic': return [
      '我在七楼旧物柜寄了对剑穗。别解，越解越紧。',
      '七楼旧物柜有张法阵校准页。空白处留给您画两笔。',
      '七楼旧物柜里有封祷文！对，就是那张糖果味儿的。',
      '七楼旧物柜里有枚旧盾徽。边角磨过了，不扎手。',
    ][j]
    case 'manualY': return [
      '九楼遗址入口往东，有本只画了半招的剑谱。剩下半招你来猜。',
      '九楼遗址入口东边有本书。您要学会了，我可就得挑着话说了。',
      '九楼遗址，进门往东找那卷旧战法。带回来！我把水都备好啦。',
      '九楼遗址入口东侧那卷旧战法，请带回来。这回你得接我一剑。',
    ][j]
    default: return [
      '这几招你都会了。下回换你教我，怎么一眼看出谁在说谎。',
      '游记里又多了好几页。我给您起了个化名，警备局认不出来的那种。',
      '好啦！从今天起，你挨了揍也得先治好自己，才许去追人。',
      '收盾吧，今天练到这儿。今晚我请客，请务必把小穗也带上。',
    ][j]
  }
}
