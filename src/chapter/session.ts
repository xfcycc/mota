import { computed, inject, onBeforeUnmount, onMounted, provide, reactive, ref, shallowRef, watch, type InjectionKey } from 'vue'
import { isDoor, isEnemy, isOrdinary, locationName, scenes, sites, siteKey, type Site } from './content/tower'
import { coins, foodDrops, gems, items, statText } from './content/items'
import { adventureProgress, jobs, mentorKeys, skillKeys, maxPassive } from './content/jobs'
import { residentSite, tour } from './content/outings'
import { lessonAt } from './content/lessons'
import { freshRun, give, has, remember, remove, type Job, type Run } from './model'
import { adjacent, arrive, autoApproach, blocked, bottleAmount, collect, drinkBottle, empty, fly, hidden, isBottle, isResource, move, neighbors, residentPosition, route, siteHere, travel, unlock } from './world'
import { apprentice, attributePoints, attributes, foodNote, learn, levelReward, resetTraining } from './inventory'
import { advanceBattle, beginBattle, shieldTotal, type Battle } from './combat'
import type BattleStage from '../battle/BattleStage.vue'
import type { RoyalCut } from '../battle/royal'
import { audible, fieldSound, sound, unlockBattleAudio, volume } from '../battle/audio'
import { target, type Beat } from '../battle/motion'
import { relicChoices, relicLimit, relics, type RelicId } from './relics'
import { chats, eventDialogue, mainStory, meetStory, passingStory, places, recordStory, type Exchange } from './content/dialogue'
import { dialogue, investigate, mapTitle, residentId, residentPresent, venues } from './residents'
import { createConversation, phrase, type Choice } from './conversation'
import { reception, mistaken } from './introductions'
import { createVoice } from './voice'
import { siteArt } from './visuals'
import { story } from './quests'
import type { FieldCue } from '../battle/sound'
import { readBook, readPreferences, readSlot, saveRun, storeValue, throneTrial, updateBook, type SaveName } from './storage'

export type Panel = 'mentor'|'journey'|'shop'|'sell'|'forge'|'skills'|'gear'|
  'bag'|'character'|'pets'|'inn'|'fly'|'manual'|'enemy'|'collection'|'battle'|'records'|'relic'|
  'archives'|'settings'|'help'|'chronicle'|'ending'|'defeat'

interface Question { title: string; body: string; label: string; action: () => void }

// 改写对白时 Vite 会热更新引用它的组件。新旧组件需共用同一个注入键。
const key:InjectionKey<ReturnType<typeof createSession>>=Symbol.for('ember-kingdom.chapter')
export function provideSession() {
  const api=createSession()
  provide(key,api)
  return api
}
export const useSession=()=>inject(key)!

/** 试玩只预置角色和站位。王座的属性、出招、词条和结算沿用正式战斗。 */
function startRun() {
  const g=freshRun()
  if (throneTrial) {
    apprentice(g,1,'旅人')
    g.seed=72
    g.experience=1180
    g.passiveLevel=maxPassive
    g.classDone=true
    g.flags.power=true
    g.flags.lesson=true
    give(g,'token',-1)
    give(g,'letter',-1)
    give(g,'writ')
    for (const key of skillKeys) learn(g,key)
    g.equipped={主手:'broken',头部:'lamp',防具:'plate',鞋子:'tracks',饰品:'ring'}
    g.gear=Object.values(g.equipped)
    g.growth['王座试玩']={mag:32,def:16,max:240}
    g.relics=['comet','ward']
    g.hp=attributes(g).max
    remove(g,sites['f8.S'])
    remove(g,sites['f10.R'])
    arrive(g,'f10',sites['f10.B'].pos+scenes.f10.width)
    recordStory(g,'f10')
    recordStory(g,'f10.R')
    g.lastMessage='王座试玩 · 点选前方的铠甲挑战'
  } else if (import.meta.env.MODE==='camp') {
    apprentice(g,0,'旅人')
    give(g,'letter',-1)
    give(g,'writ')
    g.flags['f1.C']=true
    arrive(g,'f1',sites['f2.D'].landing!)
    travel(g,sites['f1.U'])
    for (const event of ['hall','letter','f1','crown','f2']) recordStory(g,event)
    g.lastMessage=places.f2.paragraphs[0]
  }
  return g
}

function createSession() {
  const initial=readSlot('current')
  const run=ref<Run>(initial && initial!=='invalid' ? initial.run : startRun())
  // 尚未单独设置过音乐时，沿用旧版玩家的静音选择。
  const prefs=reactive(readPreferences(audible.value && volume.value>0))
  const voice=createVoice(prefs)
  const book=reactive(readBook())
  const scene=computed(()=>scenes[run.value.scene])
  const mapLabels=computed({
    get:()=>scene.value.floor>1 ? !!prefs.campLabels : prefs.labels,
    set:(value:boolean)=>{ prefs[scene.value.floor>1?'campLabels':'labels']=value },
  })
  const job=computed(()=>jobs[run.value.job??0])
  const progress=computed(()=>adventureProgress(run.value.experience))
  const freePoints=computed(()=>attributePoints(run.value))
  const levelPreview=computed(()=>levelReward(run.value,progress.value.remaining))
  const stats=computed(()=>attributes(run.value))
  const refundablePoints=computed(()=>run.value.passiveLevel-1+Object.values(run.value.learned).filter(level=>level===2).length)
  const objective=computed(()=>throneTrial && run.value.scene==='f10' && !run.value.victory
    ? {title:'王座试炼',note:'点选铠甲，迎接最后的试炼。',targets:['f10.B']}
    : story(run.value))
  const panel=ref<Panel|null>(null)
  const trail=ref<number[]>([])
  const walking=ref(false)
  const focus=ref('')
  const selected=computed(()=>{
    const base=residentSite(run.value,focus.value)
    return base?.scene===run.value.scene ? siteHere(run.value,scene.value,residentPosition(run.value,focus.value)) : undefined
  })
  const local=computed(()=>!!selected.value && at(selected.value))
  const enemyId=ref('')
  const scouting=ref(false)
  const preparing=ref(false)
  const venue=ref('')
  const item=ref('')
  const question=shallowRef<Question>()
  const theatre=createConversation()
  const { present,conversation }=theatre
  watch([panel,conversation,question],voice.stop,{flush:'sync'})
  const roadside=shallowRef<Exchange['lines']>([])
  let aftermath:Exchange[]=[]
  const firstMeeting=ref(false)
  const toast=ref('')
  // 升级时顶部只显示成长明细，地图底栏同步显示本次战果。
  const levelNotice=computed(()=>{
    const level=run.value.records[0]?.levelUp
    return level && toast.value.startsWith(level+'\n') ? level:''
  })
  const warning=ref(initial==='invalid'?'当前进度无法读取，请从存档恢复':'')
  const fight=shallowRef<Battle>()
  const stage=shallowRef<InstanceType<typeof BattleStage>>()
  const bars=reactive({hero:0,foe:0,shield:0,armor:0,charge:0})
  const playing=ref(false)
  const paused=ref(false)
  const royal=shallowRef<{cut:RoyalCut;from:number}>()
  const archiveRevision=ref(0)
  const stack:Panel[]=[]
  let walkTimer:number|undefined
  let battleTimer:number|undefined
  let toastTimer:number|undefined
  let readonly=initial==='invalid'

  // 首次读取就记住音乐选择，之后单独关闭音效再刷新也不会连带关闭音乐。
  watch(prefs,()=>{ storeValue('prefs',prefs) },{immediate:true})

  // 路过相邻地标时先讲完眼前的一段，只留最近一处的接话，不让字幕在寻路中连闪。
  let following:Exchange[]=[]
  let nearby=''
  function fieldTalk(parts:Exchange[]=[]) {
    roadside.value=parts[0]?.lines??[]
    following=parts.slice(1)
    nearby=''
  }
  function nextLine() {
    if (roadside.value.length>1) roadside.value=roadside.value.slice(1)
    else if (nearby) {
      // 真正开始说话才记入回顾。换图、略过或被新地标替换的候选不算发生过。
      fieldTalk(recordStory(run.value,nearby))
      persist(false,false)
    }
    else fieldTalk(following)
  }
  function speak(event:string) {
    const parts=recordStory(run.value,event)
    if (parts.length) fieldTalk(parts)
  }
  function clearMotion() {
    window.clearTimeout(walkTimer)
    trail.value=[]
    walking.value=false
  }
  function stopTimers() {
    clearMotion()
    voice.stop()
    royal.value=undefined
    conversation.value=undefined
    aftermath=[]
    stage.value?.stop()
    window.clearTimeout(battleTimer)
    window.clearTimeout(toastTimer)
    paused.value=false
    toast.value=''
  }
  function notify(message:string, duration=1080) {
    if (!message) return
    run.value.lastMessage=message
    toast.value=message
    window.clearTimeout(toastTimer)
    toastTimer=window.setTimeout(()=>{toast.value=''},duration)
  }
  function persist(floor=false,discover=true) {
    const g=run.value
    if (readonly) return
    if (discover) updateBook(book,g)
    const saved=saveRun('current',g)
    const landing= !floor || saveRun('floor',g)
    if (floor) archiveRevision.value++
    warning.value=(!saved || !landing) ? '本机空间不足或存储不可用，进度未保存' : ''
  }
  function commit(message?:string, cue?:FieldCue) {
    if (message) notify(message)
    if (cue) fieldSound(cue)
    persist()
  }
  function open(to:Panel, child=false) {
    clearMotion()
    if (to!=='enemy') scouting.value=false
    if (to==='gear' && run.value.flags.newGear) {
      delete run.value.flags.newGear
      persist(false,false)
    }
    if (child && panel.value) stack.push(panel.value)
    else stack.length=0
    panel.value=to
  }
  function dismiss() {
    firstMeeting.value=false
    stack.length=0
    question.value=undefined
    panel.value=null
  }
  function close() {
    if (question.value) { question.value=undefined;return }
    if (panel.value==='battle' || panel.value==='relic') return
    if (panel.value==='ending'||panel.value==='defeat') {
      run.value.pending=''
      persist()
    }
    panel.value=stack.pop()??null
    if (!panel.value) firstMeeting.value=false
    if (!panel.value && selected.value && autoApproach(run.value,selected.value)) focus.value=''
    if (panel.value==='battle') paused.value=true
    if (!panel.value) offerRelic()
  }
  function ask(title:string,body:string,label:string,action:()=>void) {
    question.value={title,body,label,action}
  }
  function confirmAction() {
    const action=question.value?.action
    question.value=undefined
    action?.()
  }
  function atDesk(opening:Exchange[]=[]) {
    clearMotion()
    reception(run.value,present,opening,()=>commit(undefined,'book'),()=>{
      close()
      select(sites['hall.X'].pos)
    },close)
  }
  function talk(title:string,body:string,icon='scroll',lines:Exchange[]=[]) {
    present([...body.split('\n\n').map(words=>phrase(title,words,icon)),...lines],{done:close})
  }
  function dramatic(kind:string) {
    fieldTalk()
    toast.value=''
    const lines=eventDialogue(kind)
    if (kind==='throne') {
      present([phrase('空王座',mainStory.throne.paragraphs[0],'crown'),...lines],{done:()=>open('ending')})
      return
    }
    const power=kind==='power'
    const intro=phrase(power?'第七号货梯':'第十一号接引令',mainStory[kind].paragraphs[0],power?'lift':'crown')
    present([intro,...lines],{done:()=>{
      run.value.pending=''
      speak(power?'freight':'bakery')
      persist()
      close()
    }})
  }
  function resume() {
    const g=run.value
    if (g.scene==='hall' && g.job===null && g.preference===null && !g.steps) {
      recordStory(g,'hall')
      remember(book.people,'hall.E')
      storeValue('book',book)
      g.flags['hall.E']=true
      atDesk(eventDialogue('hall'))
      persist()
    }
    if (g.battle) {
      showBattle(g.battle)
      unlockBattleAudio()
      enemyId.value=g.battle.target
      open('battle')
      schedule()
    } else if (g.pending==='defeat') open('defeat')
    else if (g.pending) dramatic(g.pending)
    else offerRelic()
  }
  function replace(data:Run) {
    stopTimers()
    fieldTalk()
    dismiss()
    fight.value=undefined
    focus.value=''
    item.value=''
    enemyId.value=''
    readonly=false
    run.value=data
    persist()
    resume()
  }
  function loadGame(id:SaveName) {
    const slot=readSlot(id)
    if (!slot || slot==='invalid') { notify('无法读取，已保留当前进度');return }
    ask('读取存档','当前续玩进度将被替换。手动档和楼层自动档保持不变。','读取',()=>{
      replace(slot.run)
      fieldSound('book')
      if (run.value.pending!=='defeat') notify('已回到 '+locationName(scene.value))
    })
  }
  function saveGame(id:SaveName) {
    if (id==='floor'||id==='current') return
    const save=()=>{
      const ok=saveRun(id,run.value)
      if (ok) { archiveRevision.value++;fieldSound('save') }
      notify(ok?'已保存到档位 '+id:'保存失败，旧存档未改动')
    }
    if (readSlot(id)) ask('覆盖手动档位 '+id,'此档位会被当前进度替换。','确认保存',save)
    else save()
  }
  function restart() {
    ask('新的冒险','将重置当前进度与本局种子。保留三个手动档和万界志。','重新出发',()=>{
      replace(startRun())
      notify('停战节 · 冒险者公会')
    })
  }
  /** 从失败战报回到准备页。只恢复上次的选项，确认开战才会再次扣道具。 */
  function prepareRetry() {
    const g=run.value
    const last=g.records[0]
    if (g.pending!=='defeat' || !last?.target || !at(sites[last.target])) return
    close()
    if (panel.value) return
    focus.value=last.target
    inspectEnemy(last.target,true)
    item.value=last.item
  }
  function chooseJob(j:Job,name:string) {
    const g=run.value
    if (g.job!==null || !local.value || focus.value!==mentorKeys[j]) return
    const teacher=jobs[j]
    function accept() {
      if (g.job!==null || !local.value || focus.value!==mentorKeys[j]) return
      readonly=false
      apprentice(g,j,name)
      fieldSound('chest')
      g.lastMessage='成为'+jobs[j].title+' · 已收到旧信'
      recordStory(g,'letter')
      persist(true)
      offerRelic(true)
    }
    present([phrase(teacher.mentor,teacher.invitation,undefined,'肃')],{
      note:'回应后本局职业固定为'+teacher.title+'，接着挑选一件拜师礼。',
      choices:[{label:'再想想',action:()=>{}},{label:teacher.answer,primary:true,action:accept}],
    })
  }
  /** 技能页和导师共用洗点操作，返还被动与精通点数并保留全部预设。 */
  function respec() {
    const g=run.value, points=refundablePoints.value
    if (!points || g.battle) return
    ask('免费洗点','核心被动回到 1 级，招式恢复入门，返还 '+points+' 点。三套编排保留。'+(g.job===3?'生命按比例调整。':''),'重置',()=>{
      commit(resetTraining(g),'book')
    })
  }
  function at(o:Site) {
    const g=run.value
    return !walking.value && g.scene===o.scene && siteHere(g,scene.value,o.pos)?.id===o.id &&
      (adjacent(scene.value,g.pos,o.pos) || (g.pos===o.pos && isBottle(o)))
  }
  function mark(pos:number) {
    const g=run.value, s=scene.value
    if (panel.value || question.value || !s.tiles[pos] || s.tiles[pos]==='#' || s.tiles[pos]==='~') return
    clearMotion()
    const id=g.scene+':'+pos
    if (g.marks[id]) delete g.marks[id]
    else {
      const o=siteHere(g,s,pos)
      g.marks[id]=o ? hidden(g,o) ? '旧墙' : mapTitle(g,o) : '空地'
    }
    commit(g.marks[id]?'已添加标记':'标记已移除','tap')
  }
  /** 目标只属于本次行走。改点、开面板、读档和换层都会取消未执行的到达动作。 */
  function walk(target?:Site) {
    const g=run.value, next=trail.value.shift()
    if (panel.value || question.value || g.battle || g.pending==='defeat') { clearMotion();return }
    if (next===undefined) {
      walking.value=false
      if (target && autoApproach(g,target) && at(target) && selected.value?.id===target.id) act(target)
      return
    }
    const hp=g.hp
    const step=move(g,next)
    if (step!=='moved') {
      clearMotion()
      focus.value=''
      if (step==='lethal') commit('这一步会致命，已退回上一格。','hurt')
      return
    }
    fieldSound(g.hp<hp?'hurt':'step')
    if (g.hp<hp) notify(g.lastMessage)
    // 每次寻路只在落脚时判断一次，途中一闪而过的地点不抢正在看的对白。
    if (!trail.value.length) {
      const moment=passingStory(g)
      if (moment && roadside.value.length) nearby=moment
      else if (moment) speak(moment)
    }
    persist(false,false)
    // 最后一步走完才打开面板或换图，单纯点地面不带目标。
    if (trail.value.length || target) walkTimer=window.setTimeout(()=>walk(target),90)
    else walking.value=false
  }
  /** 探查只改变点选方式，不写入存档，也不保留之前的移动或攻击目标。 */
  function toggleScouting() {
    clearMotion()
    focus.value=''
    // 立即让出地图中央，避免上一条拾取或寻路提示遮住探查目标。
    toast.value=''
    scouting.value=!scouting.value
  }
  function inspectEnemy(id:string,prepare=false) {
    enemyId.value=id
    preparing.value=prepare && at(sites[id])
    const enemy=sites[id]
    if (preparing.value && enemy.role==='chief') {
      const lines=recordStory(run.value,enemy.scene+'.before')
      if (lines.length) {
        persist(false,false)
        present(lines)
      }
    }
    item.value=''
    open('enemy',panel.value==='manual')
  }
  /** 演出只改画面上的生命和护盾。存档总是使用完整行动结算后的数据。 */
  function showBattle(b:Battle) {
    fight.value=b
    Object.assign(bars,{hero:b.report.outcome==='战败'?0:run.value.hp,foe:b.hp,shield:shieldTotal(b),armor:b.armor,charge:b.charge})
  }
  function battleImpact(beat:Beat) {
    const side=target(beat)
    if (beat.charge!==undefined) bars.charge=beat.charge
    bars[side]+=(beat.healed??0)-(beat.damage??0)
    if (beat.recovered) bars.hero+=beat.recovered
    bars[side==='hero'?'shield':'armor']+=(beat.shield??0)-(beat.absorbed??0)
  }
  async function stepFight() {
    const g=run.value
    if (paused.value || royal.value || !g.battle || panel.value!=='battle') return
    const b=g.battle, old=b.phase
    const beats:Beat[]=[]
    // 招式、日志和阶段在整招放完后再切换，避免先泄露后几段的结果。
    fight.value={...b,cooldown:{...b.cooldown},used:{...b.used},report:{...b.report,triggers:{...b.report.triggers}}}
    const result=advanceBattle(g,beats)
    // 战果在演出前存档。地图对白等面板退出才开始计时。
    if (result?.outcome==='胜利') {
      const enemy=sites[b.target]
      if (enemy.role==='chief') aftermath=recordStory(g,enemy.scene+'.after')
      if (enemy.kind==='boss') recordStory(g,'throne')
    }
    persist()
    if (stage.value) {
      playing.value=true
      const completed=await stage.value.play(beats)
      playing.value=false
      if (!completed) {
        if (run.value===g && fight.value) showBattle(b)
        return
      }
    }
    showBattle(b)
    // 一次完整行动可能越过两个门槛。只播放最终到达的阶段，致命一击直接交剑。
    if (b.target==='f10.B') {
      if (result?.outcome==='胜利') {
        royal.value={cut:'kneel',from:old}
        return
      }
      if (!result && old!==b.phase) {
        royal.value={cut:b.phase===1?'shatter':'decree',from:old}
        return
      }
    }
    if (result) {
      if (audible.value && result.outcome==='胜利') sound.play('victory',{speed:prefs.speed})
      battleTimer=window.setTimeout(finishFight,Math.max(320,600/prefs.speed))
    } else schedule(135)
  }
  /** 跳过只结束当前镜头。读档从已保存的完整行动继续，不补播入场。 */
  function finishRoyal() {
    const clip=royal.value
    if (!clip) return
    royal.value=undefined
    if (clip.cut==='kneel') finishFight()
    else schedule(180)
  }
  function schedule(delay=360) {
    window.clearTimeout(battleTimer)
    if (!royal.value && !playing.value && !paused.value && run.value.battle) battleTimer=window.setTimeout(stepFight,delay/prefs.speed)
  }
  function pause() {
    if (!run.value.battle) return
    paused.value=!paused.value
    if (!paused.value) unlockBattleAudio()
    schedule()
  }
  function finishFight() {
    dismiss()
    fight.value=undefined
    const g=run.value
    if (g.pending==='defeat') {
      fieldSound('defeat')
      open('defeat')
    }
    else if (g.pending==='throne') dramatic('throne')
    else {
      if (g.records[0]?.quick && g.records[0].outcome==='胜利') fieldSound('clear')
      const settle=()=>{
        notify(g.lastMessage,g.records[0]?.levelUp?2300:1200)
        offerRelic()
      }
      if (aftermath.length) {
        present(aftermath,{done:settle})
        aftermath=[]
      } else settle()
    }
    focus.value=''
  }
  function skip() {
    const g=run.value
    if (!g.battle || !isOrdinary(sites[g.battle.target])) return
    window.clearTimeout(battleTimer)
    stage.value?.stop()
    while (g.battle) advanceBattle(g)
    persist()
    finishFight()
  }
  function challenge(o:Site, quick=false) {
    if (scouting.value || !at(o) || !isEnemy(o) || (quick && !isOrdinary(o))) return
    const g=run.value
    const used=panel.value==='enemy' ? item.value : g.prepared
    beginBattle(g,o,used,quick)
    if (!g.battle) return
    item.value=''
    paused.value=false
    showBattle(g.battle)
    enemyId.value=siteKey(o)
    if (enemyId.value==='f10.B') {
      recordStory(g,'f10.before')
      royal.value={cut:'entrance',from:0}
    }
    persist()
    if (quick) skip()
    else { unlockBattleAudio();open('battle');schedule() }
  }
  /** 已选件数就是领取进度。未选时刷新也能从同一轮继续，旧档可依次补选。 */
  function offerRelic(justJoined=false) {
    const g=run.value
    if (g.battle || g.pending || g.relics.length>=relicLimit(g)) return
    toast.value=''
    open('relic')
    if (!g.relics.length && g.job!==null) {
      const teacher=jobs[g.job]
      const gift={speaker:teacher.mentor,words:teacher.gift}
      if (justJoined) void voice.play({speaker:'你',words:teacher.answer},gift)
      else void voice.play(gift)
    }
  }
  function chooseRelic(id:RelicId) {
    const g=run.value
    if (panel.value!=='relic' || g.job===null || !relicChoices(g).includes(id)) return
    g.relics.push(id)
    fieldSound('card')
    g.lastMessage='获得遗物 · '+relics[id].name
    const mentor=mentorKeys[g.job]
    // 选遗物时可能刷新页面，按导师的实际位置恢复授课，不依赖临时点选状态。
    const teaching=g.relics.length===1 && g.scene===residentSite(g,mentor).scene && adjacent(scene.value,g.pos,residentPosition(g,mentor))
    persist(teaching)
    dismiss()
    if (teaching) {
      focus.value=mentor
      open('mentor')
      present([phrase('旧信',mainStory.letter.paragraphs[0],'letter'),...eventDialogue('letter')])
    }
    offerRelic()
  }
  function takeFlight(key:string) {
    const before=scene.value.floor
    if (!fly(run.value,key)) { notify('尚无已走通的安全路线');return }
    fieldTalk()
    if (run.value.scene==='f1' && run.value.victory) speak('encore')
    focus.value=''
    dismiss()
    fieldSound(scene.value.floor<before?'descend':'ascend')
    notify(run.value.lastMessage)
    persist(before!==scene.value.floor)
    offerRelic()
  }

  function changeScene(o:Site) {
    const g=run.value, from=scene.value.floor
    const key=siteKey(o)
    const reason=blocked(g,o)
    if (reason) {
      if (key==='f4.E') {
        g.flags[key]=true
        const lines=recordStory(g,key)
        commit(undefined,'blocked')
        talk('第七号货梯','「停运。请去七层配电室送电。」\n\n库房钥匙由配电室保管。电工要进库房，请先找电工。','lift',lines)
      } else {
        if (key==='f8.J') { speak(key);persist(false,false) }
        fieldSound('blocked');notify(reason,1400)
      }
      return
    }
    if (key==='f10.U') {
      const lines=recordStory(g,key)
      persist(false,false)
      talk('下一站 · 襄阳城','门外传来一阵遥远的鼓声。\n\n第一章已经完成。第二章尚未开放。你仍可回家，或在旧楼层寻找遗漏的宝物。','tower',lines)
      return
    }
    const first=o.target && !g.visited.includes(sites[o.target].scene)
    if (!travel(g,o)) return
    fieldTalk()
    if (first) speak(g.scene)
    if (g.scene==='f1' && g.victory) speak('encore')
    const floor=scene.value.floor
    const arrival:Record<string,string>={
      f5:'七号铺黄钥匙到货',f6:'站台安全 · 留意背后的射线',
      f9:'旧战法就在入口东侧',ring:'回梯可原路返回',home:'欢迎回家，陛下',
    }
    clearMotion()
    focus.value=''
    fieldSound(from===floor?'enter':floor>from?'ascend':'descend')
    notify(g.lastMessage+(first&&arrival[g.scene]?' · '+arrival[g.scene]:''),1450)
    if (first) g.lastMessage=places[g.scene].paragraphs[0]
    persist(from!==floor)
    offerRelic()
  }

  /** 普通人物的闲聊可以接着选，调查物保留一次性的教材与线索提示。 */
  function visit(o:Site,opening:Exchange[]) {
    const g=run.value,key=siteKey(o)
    const person=o.kind==='npc' && residentPresent(g,key)
    const page=person?chats[residentId(key)]:undefined
    const hello=phrase(page?.title??o.title,dialogue(g,key,firstMeeting.value),siteArt(g,o))
    const material=g.job===null?undefined:lessonAt(g.job,key)
    const lines=person && opening.length ? opening : [hello,...opening]
    if (material && has(g,material.id)) lines.push(phrase(material.name,material.note,material.icon))
    const choices:Choice[]=[]
    function listen(parts:Exchange[]) {
      present(parts,choices.length?{choices:[...choices,{label:'告辞',action:close}]}:{done:close})
    }
    if (key==='hall.E' && g.job!==null) choices.push({label:'查看值勤表',icon:'notes',action:()=>{
      listen([phrase('贝蒂',tour(g).map((stop,j)=>jobs[j].mentor+'　'+stop.where).join('\n'),'clerk')])
    }})
    for (const topic of page?.exchanges??[]) choices.push({label:topic.title,action:()=>listen([topic])})
    listen(lines)
  }
  function act(o:Site) {
    const g=run.value, key=siteKey(o)
    if (scouting.value || !at(o) || panel.value) return
    if (isEnemy(o)) {
      if (isOrdinary(o)) challenge(o,prefs.quick)
      else inspectEnemy(key,true)
      return
    }
    if (isDoor(o)) {
      if (o.kind==='yellow' || !has(g,o.kind)) {
        const msg=unlock(g,o)
        if (g.removed[o.id]) speak(key)
        commit(msg,g.removed[o.id]?'unlock':'blocked')
        return
      }
      ask(o.title,'消耗 1 把'+items[o.kind].name+'，开启后剩余 '+(g.bag[o.kind]-1)+' 把。','确认开门',()=>{
        if (!at(o)) return
        const message=unlock(g,o)
        if (g.removed[o.id]) speak(key)
        commit(message,'unlock')
      })
      return
    }
    if (isBottle(o)) {
      const value=drinkBottle(g,o)
      commit(value?'生命 +'+value:'生命已满，血瓶留在原处',value?'drink':'tap')
      focus.value=''
      return
    }
    if (isResource(o)) {
      const message=collect(g,o)
      const cue=o.kind==='key'?'key':o.kind==='chest'?'chest':o.kind==='gold'?'coin':o.kind==='skill'?'book':'take'
      if (message) { speak(key);commit(message,cue) }
      focus.value=''
      return
    }
    if (o.kind==='secret') {
      if (key==='f4.w') {
        g.flags[key]=true
        remove(g,o)
        speak(key)
        commit('你推开松砖，旧牢房露出一条缝','lever')
      } else if (!g.flags[key]) {
        g.flags[key]=true
        const secret=key==='f1.H'?'八号军需旧铺':key==='f3.R'?'地下军械库':'寄存室'
        commit('发现'+secret+' · 再点进入','lever')
      } else changeScene(o)
      return
    }
    if (o.kind==='stairs' || o.kind==='building') { changeScene(o);return }
    if (key==='f1.C' && g.job===null) {
      talk('倒扣的铜冠','「别掀，鸡翅还差一会儿。」奥古斯把你的手拍开，偷偷塞给你一小块焦边。','copperCrown')
      return
    }
    if (key==='f1.C' && !has(g,'writ') && has(g,'letter')) {
      give(g,'letter',-1)
      give(g,'writ')
      g.flags[key]=true
      g.pending='crown'
      g.lastMessage='接引令显现 · 北门已开放'
      recordStory(g,'crown')
      commit(undefined,'lever')
      dramatic('crown')
      return
    }
    if (o.kind==='switch') {
      const power=key==='f7.L'
      if (g.flags[key]) { notify(power?'供电已经恢复':'西侧回梯已开启');return }
      ask(o.title,power?'恢复货梯和北梯供电，七号铺也会收到新货。':'抬起门闩，打通遗址与八层展柜之间的双向回梯。',power?'送电':'开启',()=>{
        if (!at(o)) return
        g.flags[key]=true
        g.flags[power?'power':'latch']=true
        if (power) {
          give(g,'yellow')
          g.pending='power'
          g.lastMessage='王城重新亮起 · 黄钥匙 +1'
          recordStory(g,'power')
          dramatic('power')
        }
        commit(power?undefined:'回梯已开启','lever')
      })
      return
    }
    if (key==='f3.J' && !residentPresent(g,key)) {
      talk('空军盔','咕叽把军盔刷得锃亮。回魔王城，去七号铺旁找它吧。','hat')
      return
    }
    if (o.kind==='npc' && residentPresent(g,key)) {
      firstMeeting.value=!g.flags[residentId(key)]
      remember(book.people,residentId(key))
      storeValue('book',book)
    }
    const teacher=mentorKeys.indexOf(key)
    const seeking=teacher>=0 && g.job===null && g.preference!==null
    // 一旦互报过姓名，改过偏好或重新读档也不会再把同一个人认错。
    const opening=seeking && firstMeeting.value
      ? recordStory(g,'meet'+teacher+'.'+g.preference)
      : meetStory(g,key)
    const message=investigate(g,o)
    commit(message,message?'take':o.kind==='npc'?'talk':'book')
    if (seeking && teacher!==g.preference && !g.storyLog.includes('meet'+teacher+'.pitch')) {
      mistaken(g,teacher as Job,present,opening,()=>commit(undefined,'talk'),()=>open('mentor'),close)
    } else if (teacher>=0) {
      if (opening.length) present(opening,{done:()=>open('mentor')})
      else open('mentor')
    }
    else if (g.job===null && key==='hall.E') atDesk(opening)
    else if (g.job===null && o.kind==='service') talk(o.title,'「还没领到冒险证呀？先去找老师签个名。放心，给你留着呢。」', 'scroll')
    else if (g.job===null) visit(o,opening)
    else if (key==='inn.P') open('pets')
    else if (key==='shop.T') open('forge')
    else if (key==='inn.I' || venues[key]) {
      const serve=()=>key==='inn.I'?open('inn'):goShop(venues[key])
      if (o.kind==='npc' && firstMeeting.value) {
        const lines=opening.length?opening:[phrase(o.title,dialogue(g,key,true),siteArt(g,o))]
        present(lines,{done:serve})
      } else {
        if (opening.length) fieldTalk(opening)
        serve()
      }
    }
    else visit(o,opening)
  }
  function select(pos:number, pressedInMotion=false) {
    if (panel.value || question.value || run.value.battle) return
    const g=run.value, s=scene.value
    const wasMoving=walking.value || pressedInMotion
    clearMotion()
    const o=siteHere(g,s,pos)
    if (scouting.value) {
      if (o && isEnemy(o)) {
        fieldSound('book')
        inspectEnemy(siteKey(o))
      } else {
        scouting.value=false
        fieldSound('tap')
      }
      return
    }
    if (wasMoving && pos===g.pos) { focus.value='';return }
    focus.value=o?siteKey(o):''
    if (o && !autoApproach(g,o)) {
      if (!wasMoving && at(o)) act(o)
      else fieldSound('tap')
      return
    }
    if (o && at(o)) { act(o);return }
    if (!o && (pos===g.pos || !empty(g,s,pos))) return
    trail.value=route(g,o ? neighbors(s,pos) : pos)
    if (!trail.value.length) {
      fieldSound('blocked')
      if (o && isBottle(o)) notify('还走不到这瓶药旁边，先打通一条路')
      else notify(o?'没有能抵达的相邻空地':'这里暂时走不通')
      return
    }
    walking.value=true
    walk(o)
  }

  function describe(o:Site) {
    const g=run.value,k=siteKey(o)
    if (hidden(g,o)) return k==='f3.R'?'封条的纸角正向上飘。':'砖缝里透出一点风。'
    if (k==='f3.Y') return '黄钥匙 ×1 · 侧梯通向守卫甲身后。'
    if (k==='f4.E' && !g.flags.power) return '第七号货梯 · 停运中'
    if (k==='f3.d') return '两盏灯分别连着东西岗亭。'
    if (k==='f1.C' && !has(g,'writ')) return g.job===null?'好香，底下好像藏着什么。':'点选调查，开启北门'
    if (k==='f1.F') return '购买武器、钥匙或回收旧装备'
    if (k==='f1.I') return '住宿与驿站换伴'
    if (k==='f1.B') return '购买食品'
    if (o.kind==='switch') return g.flags[k]?'已开启':k==='f7.L'?'在旁边操作，接通货梯与北梯电源':'在旁边操作，打通 8F 回梯'
    if (isDoor(o)) return '相邻开启 · 需要 1 把'+items[o.kind].name
    if (coins[k]) return '金币 +'+coins[k]
    if (isBottle(o)) return '点取恢复最多 '+bottleAmount(o)+' 生命，路过不消耗'
    if (o.kind==='heal') return foodNote(g,foodDrops[k]??'small')
    if (o.kind==='gem') return statText(gems[o.tag])
    if (g.job!==null && (o.kind==='skill' || o.kind==='task' && !g.flags[k])) {
      const item=lessonAt(g.job,k)
      if (item) return item.name+' · 找'+jobs[g.job].mentor+'，'+item.reward
    }
    if (o.kind==='stairs' || o.kind==='building') return blocked(g,o) || '点选前往'
    if (o.kind==='equip') return '拾取后在装备页穿戴'
    if (o.kind==='chest') return '点选后自动走近并开箱'
    return '点选后自动走近'
  }
  function goShop(name:string) {
    venue.value=name
    open('shop',true)
  }
  onMounted(()=>{
    // 军营独立试玩跳过拜师，首次显示候选前也要保存本局种子。
    if (!initial && import.meta.env.MODE==='camp') persist()
    resume()
  })
  onBeforeUnmount(stopTimers)
  return { run,book,prefs,mapLabels,scene,job,stats,progress,freePoints,levelPreview,objective,panel,toast,levelNotice,warning,trail,walking,
    roadside,firstMeeting,nextLine,fieldTalk,...theatre,atDesk,voice,
    focus,selected,local,enemyId,preparing,item,venue,question,fight,stage,bars,battleImpact,playing,paused,royal,finishRoyal,archiveRevision,
    open,close,ask,confirmAction,commit,mark,select,act,at,describe,clearMotion,
    saveGame,loadGame,restart,prepareRetry,chooseJob,chooseRelic,scouting,toggleScouting,inspectEnemy,challenge,skip,pause,
    takeFlight,refundablePoints,respec }
}
