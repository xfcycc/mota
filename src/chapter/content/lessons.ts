import { give, has, type Job, type Run } from '../model'
import { jobs, skills } from './jobs'
import { eventDialogue } from './dialogue'
import { whereabouts } from './outings'

type Material='token'|'manualC'|'trace'|'manualD'|'relic'|'manualY'
type Technique='C'|'D'|'Y'
const investigations=['f3.T','f4.M','f5.H','f3.T']

/** 一个职业一套教材。用同一份资料生成地图拾取、背包说明和导师授课内容。 */
export const courses=jobs.map((job,j)=>{
  function lesson(id:Material,site:string,source:string,skill?:Technique) {
    const event='mentor'+j+'.'+id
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
  ]
})
export type Lesson=typeof courses[number][number]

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
      '我在三楼西南角的旧教室看见一本'+title+'。第三招接第四招的地方，书上画得有点怪。拿回来咱俩试试？',
      '三楼西南角的教室有本'+title+'。如果您在扉页上看见一笔赔偿金，还请把那页轻轻翻过去。',
      '三楼旧教室的'+title+'我可熟了！从南边的楼梯往西走。顺路给我捎一杯冰水好不好？',
      '三楼西南角有本'+title+'。方便的话，请连粉笔也带一小截回来。贝蒂提醒过我，不能用剑在地上划线。',
    ][j]
    case 'trace': return [
      '三楼守城碑旁边有两道剑痕。拓回来给我看看？我想知道这里也有谁在练二刀流。',
      '能替我描一下四楼货梯边的法阵吗？照原样画就好。缺了的那段千万别补，尤其是您还带着行李的时候。',
      '五楼救护站那块白布上有两个名字，听说快看不清啦。让她们见识一下水之女神的本事吧！',
      '如果你路过三楼，请把守城碑的誓言拓一份回来。我想听听你对那句话的理解。',
    ][j]
    case 'manualD': return [
      '六楼站台那本'+title+'，有一页正好画着你刚才问的那种重甲。要是我去拿，估计又得在武器箱那儿蹲半天。',
      '六楼的站务员推荐了一本'+title+'。若真能让我每天晚起一刻钟，我愿意把那座站台写进游记。',
      '六楼有本'+title+'。书名倒是挺好听的，就是这个上课时间……可以商量的吧？',
      '请留意六楼运货站的'+title+'。有些声音能盖过车轮与汽笛，甚至能让已经冲出去的骑士停步。',
    ][j]
    case 'relic': return [
      '我那对剑穗寄在七楼的旧物柜了。麻烦你替我拿回来。嗯，今晚出门要用，天黑以后你就知道为什么了。',
      '我的法阵校准页在七楼旧物柜里。折起来时，请让画着星星的那面朝里。别把那位小小的魔女蹭掉了。',
      '七楼柜子里有封祷文。封口有颗爱心，特别好认！我亲手做的哦。里面那几行小字，你也读读看。',
      '我把一枚旧盾徽寄在七楼的柜子里了。找到了请带回来。只差最后一笔，我还没想好该怎么添。',
    ][j]
    case 'manualY': return [
      '九楼遗址入口东边有本剑谱，只画了半招。你觉得后半招去哪儿了？我有个猜想。',
      '九楼遗址入口东边那本书专门讲怎么对付魔法师。您突然这么有干劲，我这做老师的心情有点复杂呢。',
      '九楼遗址入口往东有卷旧战法。我已经替你想好练习的办法了！你说公会的屋顶，防水吗？',
      '九楼遗址入口东侧有卷旧战法。若你愿意学那一招，下一次，我会用真正的剑。',
    ][j]
    default: return [
      '我刚把今晚的计划改了。两个人，沿河慢慢走，不赶时间。……你看，连「不赶时间」我都写进计划里了。',
      '您在我的游记里已经有整整六页了。书出版后我会寄一本给您。放心，这回连邮费也是我出。',
      '六堂课全学会了！来，站我旁边。今天的宴会表演，最后那道彩虹就交给你啦！',
      '今天的训练已经结束。接下来我想以朋友的身份邀请你共进晚餐。第五把椅子，我已经摆好了。',
    ][j]
  }
}
