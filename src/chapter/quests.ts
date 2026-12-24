import { jobs, mentorKeys } from './content/jobs'
import { preferences, residentSite, tour, whereabouts } from './content/outings'
import { chiefs, siteKey } from './content/tower'
import { floorHints } from './content/deployment'
import { awaitingLetter, give, has, taken, type Run } from './model'
import { completed, courses, lessonSource, type Lesson } from './content/lessons'
import { recordStory } from './content/dialogue'
import { learn } from './inventory'

function canStudy(g:Run,item:Lesson) {
  return has(g,item.id) && !completed(g,item) && (item.id!=='relic' || g.flags.lesson)
}

/** 三本书可以独立学习。两件传承物可一起带回，旧物的故事接在调查课之后。 */
export function training(g:Run) {
  const job=jobs[g.job!], all=courses[g.job!]
  const ready=all.filter(item=>canStudy(g,item))
  const missing=all.filter(item=>!item.id.startsWith('case') && !completed(g,item) && !has(g,item.id))
  const locked=has(g,'relic') && !g.flags.lesson
  const hint=ready.length?'带上'+ready.map(i=>i.name).join('、')+'。'+whereabouts(g,g.job!)+'。'
    : locked?'旧物先收好。去调查'+job.clue+'，再一起带给师父。'
    : missing.length?'下一课的线索在'+lessonSource(g,missing[0])+'。'
    : all.every(item=>completed(g,item))?'基础课和六本奇案教材都学完了。'
    : '六堂基础课已完成。十界奇案另有教材，拿到后再来找师父。'
  return {title:job.task,ready,missing,locked,hint}
}

/** 只结算玩家回应的这一课，消耗对应实物并记录可回看的师徒对白。 */
export function practice(g:Run,contact:string,id:string) {
  if (g.job===null || g.battle || mentorKeys[g.job]!==contact || g.scene!==residentSite(g,contact).scene) return
  const item=courses[g.job].find(entry=>entry.id===id)
  if (!item || !canStudy(g,item)) return
  if (item.skill) {
    if (!learn(g,item.skill)) return
  } else {
    g.points++
    if (id==='trace') g.flags.lesson=true
    if (id==='relic') g.classDone=true
  }
  give(g,id,-1)
  recordStory(g,item.event)
  return item
}

/** 仅在见过对应区域后记录独特装备，拾取即完成，换下或售出也不重置。 */
export function treasures(g:Run) {
  return [
    { scene:'secret', key:'secret.G', item:'watch', clue:'击败地下军械库的零号，进入北侧库房。' },
    { scene:'f8', key:'f8.S', item:'broken', clue:'展柜正门由赫尔看守，侧门需要一把蓝钥匙。' },
    { scene:'ring', key:'ring.R', item:'ring', clue:'从王座红门内的回梯进入，用蓝钥匙开启宝库。' },
  ].filter(t=>g.visited.includes(t.scene)).map(t=>({ ...t, found:taken(g,t.key) }))
}

// 沈鸢的内页与公示分开。小穗只在账本上记这笔欠款，战利品仍按战斗结果结算。
export const caseReport = [
  '陆长生遇害案　·　已结案。宁宁受控，解除嫌疑。姓名不进公报。',
  '凶手为旧版《基础剑术》留存的勇者莱因哈特的教学人格。已在王座厅确认死亡。',
  '对外通报　「旧军械库线路老化，已修复。」',
  '小穗的账本　委托费 300，赔偿 327。老大，下回咱们从门走吧。还欠 27 枚金币呢。',
]

/** 首页只给一条当前进度提示，主线不会因为先拿钥匙、先送电而回退。 */
export function story(g:Run) {
  const target=(title:string,note:string,...targets:string[])=>({title,note,targets})
  if (g.job===null) {
    const j=g.preference
    if (j===null) return target('公会柜台','找贝蒂。她替你约了几位外地老师。','hall.E')
    const clue=tour(g)[j].where+' · '+preferences[j].look
    return target('寻找'+jobs[j].mentor,(g.scene==='f1'?'':'出门去')+clue,
      g.scene==='f1'?mentorKeys[j]:g.scene+'.X')
  }
  if (awaitingLetter(g)) return g.relics.length
    ? target('公会来信','点身旁的纸鸟，拆开随信的委托。')
    : target('拜师礼','挑选一件遗物。')
  if (!has(g,'writ')) return g.scene==='hall' ? target('前往广场','带上陆长生的遗嘱，从南门出去。','hall.X')
    : target('重勘现场','去广场烤摊旁，检查倒扣的铜冠。','f1.C')
  if (g.victory) return target('案卷已封存','回王宫旧区的工作室，或去北梯看看襄阳。','f1.P')
  const chief=chiefs[g.scene]
  if (chief && !g.removed[chief.id])
    return target('击败守将',floorHints[g.scene],siteKey(chief))
  if (!g.visited.includes('f4')) {
    if (g.scene==='f3') return target('旧城岗哨','正梯通南厅，黄门侧梯绕过守卫。')
    if (g.scene==='f2') return target('穿过北闸','黄钥匙可以留着，也可以回城取赤晶石。')
    return target('追查旧课本','凭封存令出北门，从废弃军营查起。','f1.U')
  }
  if (!g.flags.power) {
    if (g.scene==='f7') return taken(g,'f7.F') ? target('恢复供电','扳下北侧电杆，让旧设备通电。别忘了蓝钥匙。','f7.L')
      : target('配电室','击败炉心，接近配电杆。','f7.F')
    return target('停运的货梯','经箭阵和运货站，去 7F 恢复供电。')
  }
  if (taken(g,'f10.R')) return target('最后一间密室','直行迎战铠甲。西侧回梯通往宝库。','f10.B')
  if (has(g,'red')) return target('走向王座','从藏馆穿过遗址，去 10F 开红门。','f10.R')
  if (taken(g,'f4.B') || has(g,'blue')) return target('王座红钥匙','在 4F 库房。也可以先去 8F 取剑。',taken(g,'f4.B')?'f4.R':'f4.B')
  if (!taken(g,'f7.B')) return target('库房钥匙','第一把蓝钥匙在 7F 货梯旁。','f7.B')
  return target('备用蓝钥匙','9F 残影守着一把，七号铺也有售。',taken(g,'f9.H')?'f9.B':'f9.H')
}
