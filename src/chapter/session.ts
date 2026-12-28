import { computed, inject, onBeforeUnmount, onMounted, provide, reactive, ref, shallowRef, watch, type InjectionKey } from 'vue'
import { isDoor, isEnemy, isOrdinary, locationName, scenes, sites, siteKey, type Site } from './content/tower'
import { items } from './content/items'
import { adventureProgress, jobs, mentorKeys, skills, skillKeys, maxPassive } from './content/jobs'
import { apprenticeship } from './content/cast'
import { profiles } from './content/notebook'
import { residentSite, tour } from './content/outings'
import { lessonAt } from './content/lessons'
import { caseLocation, caseSteps, doorOf, finishCase, pendingSteps, reunionAt, type CaseStep } from './content/cases'
import { awaitingLetter, freshRun, give, has, remember, remove, type Job, type Run } from './model'
import { adjacent, arrive, autoApproach, blocked, bottleAmount, collect, drinkBottle, empty, flightNetwork, fly, hidden, isBottle, isResource, move, neighbors, residentPosition, route, siteHere, travel, unlock } from './world'
import { discoveryAt, resolveDiscovery, setbackNeed, smallTalkKey, suggestDiscovery, suiPrompts, unreadLesson, type Discovery } from './cityStories'
import { apprentice, attributePoints, attributes, learn, levelReward, resetTraining } from './inventory'
import { advanceBattle, beginBattle, shieldTotal, type Battle } from './combat'
import type BattleStage from '../battle/BattleStage.vue'
import { cuts, type RoyalCut } from '../battle/royal'
import { audible, fieldSound, sound, unlockBattleAudio, volume } from '../battle/audio'
import { target, type Beat } from '../battle/motion'
import { relicChoices, relicLimit, relics, type RelicId } from './relics'
import { chats, eventDialogue, journalEvents, mainStory, meetStory, places, recordStory, storyTopics, type Exchange } from './content/dialogue'
import { dialogue, investigate, mapTitle, residentId, residentPresent, venues } from './residents'
import { createConversation, phrase, type Choice } from './conversation'
import { reception, mistaken } from './introductions'
import { createVoice } from './voice'
import { siteArt } from './visuals'
import { story, treasures } from './quests'
import type { FieldCue } from '../battle/sound'
import { readBook, readPreferences, readSlot, saveRun, storeValue, throneTrial, updateBook, type SaveName } from './storage'

export type Panel = 'mentor'|'journey'|'shop'|'sell'|'forge'|'skills'|'gear'|
  'bag'|'character'|'inn'|'fly'|'manual'|'enemy'|'collection'|'battle'|'records'|'relic'|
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
    apprentice(g,1,g.name)
    g.seed=72
    g.experience=1180
    g.passiveLevel=maxPassive
    g.classDone=true
    g.flags.power=true
    g.flags.lesson=true
    give(g,'token',-1)
    give(g,'writ')
    for (const key of skillKeys) learn(g,key)
    g.equipped={主手:'broken',头部:'lamp',防具:'plate',鞋子:'tracks',饰品:'ring'}
    g.gear=Object.values(g.equipped)
    // 专用试玩存档跳过九层拾取，以预置成长补足属性，不改正式冒险或首领参数。
    g.growth['王座试玩']={mag:240,def:178,speed:56,max:4300}
    g.relics=['comet','ward']
    g.hp=attributes(g).max
    remove(g,sites['f8.S'])
    remove(g,sites['f10.R'])
    arrive(g,'f10',sites['f10.B'].pos+scenes.f10.width)
    g.lastMessage='独立试玩 · 点前方王铠，开始本案决战'
  } else if (import.meta.env.MODE==='camp') {
    apprentice(g,0,g.name)
    give(g,'writ')
    g.flags['f1.C']=true
    arrive(g,'f1',sites['f2.D'].landing!)
    travel(g,sites['f1.U'])
    for (const event of ['hall.E','letter','crown']) recordStory(g,event)
    g.lastMessage=places.f2.paragraphs[0]
  }
  return g
}

function createSession() {
  const initial=readSlot('current')
  const atTitle=ref<'new'|'resume'|false>(!initial && import.meta.env.MODE!=='camp'?'new':false)
  const run=ref<Run>(initial && initial!=='invalid' ? initial.run : startRun())
  // 尚未单独设置过音乐时，沿用旧版玩家的静音选择。
  const prefs=reactive(readPreferences(audible.value && volume.value>0))
  const voice=createVoice(prefs)
  const book=reactive(readBook())
  const openingTitle=ref(false)
  const history=computed(()=>{
    const events=journalEvents(run.value)
    // 旧档中的珍宝只有拾取标记，放在早期见闻里，避免盖住刚写下的近记。
    for (const t of treasures(run.value)) {
      const key='treasure.'+t.item
      if (t.found && !events.includes(key)) events.unshift(key)
    }
    return events
  })
  const met=computed(()=>Object.keys(chats).filter(id=>run.value.flags[id]))
  // 仅收藏已经发生的经历。读档或重开时，工作室仍可查看此前认识的人。
  watch([history,met],([events,people])=>{
    const count=book.events.length+book.people.length
    for (const key of events) remember(book.events,key)
    for (const id of people) remember(book.people,id)
    if (count!==book.events.length+book.people.length) storeValue('book',book)
  },{immediate:true})
  const roster=computed(()=>atTitle.value
    ? profiles(run.value,book.events,book.people)
    : profiles(run.value,history.value,met.value))
  const scene=computed(()=>scenes[run.value.scene])
  const mapLabels=computed({
    get:()=>scene.value.floor>1 ? !!prefs.campLabels : prefs.labels,
    set:(value:boolean)=>{ prefs[scene.value.floor>1?'campLabels':'labels']=value },
  })
  const job=computed(()=>jobs[run.value.job??0])
  const paperBird=computed(()=>awaitingLetter(run.value) && run.value.relics.length>0)
  const progress=computed(()=>adventureProgress(run.value.experience))
  const freePoints=computed(()=>attributePoints(run.value))
  const levelPreview=computed(()=>levelReward(run.value,progress.value.remaining))
  const stats=computed(()=>attributes(run.value))
  const refundablePoints=computed(()=>run.value.passiveLevel-1+Object.values(run.value.learned).filter(level=>level===2).length)
  const objective=computed(()=>throneTrial && run.value.scene==='f10' && !run.value.victory
    ? {title:'最后一间密室',note:'点选前方的铠甲，给教官下课。',targets:['f10.B']}
    : story(run.value))
  const panel=ref<Panel|null>(null)
  const returning=ref(false)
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
  const royal=shallowRef<{cut:RoyalCut;from:number;startPaused?:boolean}>()
  const archiveRevision=ref(0)
  const stack:Panel[]=[]
  let walkTimer:number|undefined
  let battleTimer:number|undefined
  let toastTimer:number|undefined
  let readonly=initial==='invalid'

  // 首次读取就记住音乐选择，之后单独关闭音效再刷新也不会连带关闭音乐。
  watch(prefs,()=>{ storeValue('prefs',prefs) },{immediate:true})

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
    stage.value?.stop()
    playing.value=false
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
    returning.value=false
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
    returning.value=stack.length>0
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
    reception(run.value,present,opening,silent=>silent?persist(false,false):commit(undefined,'book'),()=>{
      close()
      select(sites['hall.X'].pos)
    },close)
  }
  function talk(title:string,body:string,icon='scroll',lines:Exchange[]=[]) {
    present([...body.split('\n\n').map(words=>phrase(title,words,icon)),...lines],{done:close})
  }
  // present 会从 from 处截取余下对白，进度仍按整场的行号保存。只在翻页时写入。
  watch(theatre.cursor,index=>{
    const g=run.value, active=conversation.value
    if (!index || !active || (g.pending!=='aftermath' && g.pending!=='throne')) return
    g.pendingLine=(active.from??0)+index
    persist(false,false)
  })
  /** 战后对白逐句恢复。播完或跳过后先保存新状态，再进入结案单或发放选礼机会。 */
  function postBattleDialogue(parts:Exchange[],done:()=>void) {
    const g=run.value
    present(parts,{from:g.pendingLine,done:()=>{
      delete g.pendingLine
      g.pending=g.pending==='throne'?'ending':''
      persist(false,false)
      done()
    }})
  }
  function dramatic(kind:string) {
    toast.value=''
    const lines=eventDialogue(kind)
    if (kind==='throne') {
      postBattleDialogue([phrase('空王座',mainStory.throne.paragraphs[0],'coin'),...lines],()=>open('ending'))
      return
    }
    const power=kind==='power'
    const intro=phrase(power?'分离机':'现场勘验',mainStory[kind].paragraphs[0],power?'breakers':'case.crown')
    present([intro,...lines],{done:()=>{
      const g=run.value
      // 旧档可能在演出前已领过奖励。按实际任务状态结算，避免读档后再发一份。
      if (power && !g.flags.power) {
        g.flags['f7.L']=true
        g.flags.power=true
        give(g,'yellow')
        g.lastMessage='王城重新亮起 · 黄钥匙 +1'
      } else if (kind==='crown' && !has(g,'writ')) {
        give(g,'letter',-1)
        give(g,'writ')
        g.flags['f1.C']=true
        g.lastMessage='收到封存令 · 北门已开放'
      }
      recordStory(g,kind)
      g.pending=''
      persist()
      close()
    }})
  }
  // 初次载入还没有唤醒音频的手势，王座演出等玩家按「继续」再开口。
  function resume(onLoad=false) {
    const g=run.value
    if (g.battle) {
      showBattle(g.battle)
      unlockBattleAudio()
      enemyId.value=g.battle.target
      open('battle')
    }
    if (g.pendingCut) playPendingCut(onLoad && voice.enabled.value)
    else if (g.battle) schedule()
    else if (g.pending==='aftermath') finishFight()
    else if (g.pending==='defeat' || g.pending==='ending') open(g.pending)
    else if (g.pending) dramatic(g.pending)
    else offerRelic()
  }
  function replace(data:Run) {
    stopTimers()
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
      atTitle.value=false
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
    ask('新的冒险','将重置当前进度，保留手动存档和万界志。','重新出发',()=>{
      replace(startRun())
      if (import.meta.env.MODE!=='camp') atTitle.value='new'
      else notify(run.value.lastMessage)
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
    const teacher=jobs[j],part=apprenticeship[j]
    function finishApprenticeship() {
      if (g.job!==null || !local.value || focus.value!==mentorKeys[j]) return
      readonly=false
      apprentice(g,j,name)
      recordStory(g,'accept.'+j)
      fieldSound('chest')
      g.lastMessage='成为'+teacher.title
      persist(true)
      offerRelic()
    }
    function accept() {
      // 答话和赠礼走正常的逐句对话，结束或跳过后才结算职业并打开选礼界面。
      present([part],{from:1,done:finishApprenticeship})
    }
    present([{...part,lines:part.lines.slice(0,1)}],{
      note:'拜师后职业固定为'+teacher.title,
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
    persist(false,false)
    // 最后一步走完才打开面板或换图，单纯点地面不带目标。
    if (trail.value.length || target) walkTimer=window.setTimeout(()=>walk(target),g.scene==='f1'?62:90)
    else walking.value=false
  }
  /** 探查记录按本局的具体站位区分，同名怪物也可能有不同的属性和词条。 */
  function scouted(id?:string) {
    return !!id && !!run.value.flags['scouted:'+id]
  }
  function toggleScouting() {
    clearMotion()
    focus.value=''
    // 立即让出地图中央，避免上一条拾取或寻路提示遮住探查目标。
    toast.value=''
    scouting.value=!scouting.value
  }
  function inspectEnemy(id:string,prepare=false) {
    if (!prepare && !scouted(id)) return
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
      if (enemy.role==='chief' && recordStory(g,enemy.scene+'.after').length) g.pending='aftermath'
      if (enemy.kind==='boss') {
        // 高伤害能越过血线，但不能漏记小穗如何封门。结算和奖励依旧只发生一次。
        for (const event of ['case.shatter','case.decree','case.kneel','throne']) recordStory(g,event)
      }
    }
    if (!result && b.target==='f10.B' && old!==b.phase) {
      recordStory(g,'case.shatter')
      if (b.phase===2) recordStory(g,'case.decree')
    }
    // 先保存即将演出的第一幕。攻击动画中途切到存档页时，战斗组件会卸载。
    if (b.target==='f10.B' && (result?.outcome==='胜利' || !result && old!==b.phase)) {
      g.pendingCut=cuts[old+1]
    }
    persist()
    if (stage.value) {
      playing.value=true
      const completed=await stage.value.play(beats)
      if (run.value!==g) return
      playing.value=false
      if (!completed) {
        if (fight.value) showBattle(b)
        return
      }
    }
    showBattle(b)
    if (g.pendingCut) { playPendingCut();return }
    if (result) {
      if (audible.value && result.outcome==='胜利') sound.play('victory',{speed:prefs.speed})
      battleTimer=window.setTimeout(finishFight,Math.max(320,600/prefs.speed))
    } else schedule(135)
  }
  /** 加载已有战果对应的镜头，不再执行造成这次转场的攻击。 */
  function playPendingCut(startPaused=false) {
    const cut=run.value.pendingCut
    if (cut) royal.value={cut,from:Math.max(0,cuts.indexOf(cut)-1),startPaused}
  }
  /** 播完或跳过都只推进一幕。越过两条血线时，先补齐演出再恢复战斗或结案。 */
  function finishRoyal() {
    const clip=royal.value
    if (!clip) return
    const g=run.value
    const phase=g.battle?.phase??3
    const next=cuts.indexOf(clip.cut)+1
    if (next<=phase) g.pendingCut=cuts[next]
    else delete g.pendingCut
    persist(false,false)
    if (g.pendingCut) { playPendingCut();return }
    royal.value=undefined
    if (clip.cut==='kneel') finishFight()
    else schedule(180)
  }
  function schedule(delay=360) {
    window.clearTimeout(battleTimer)
    if (royal.value || playing.value || paused.value || !run.value.battle) return
    if (run.value.pendingCut) playPendingCut()
    else battleTimer=window.setTimeout(stepFight,delay/prefs.speed)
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
      if (g.pending==='aftermath') postBattleDialogue(eventDialogue(g.scene+'.after'),settle)
      else settle()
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
      g.pendingCut='entrance'
    }
    persist()
    if (quick) skip()
    else { unlockBattleAudio();open('battle');schedule() }
  }
  /** 已选件数就是领取进度。未选时刷新也能从同一轮继续，旧档可依次补选。 */
  function offerRelic() {
    const g=run.value
    if (g.battle || g.pending || g.relics.length>=relicLimit(g)) return
    toast.value=''
    open('relic')
  }
  function chooseRelic(id:RelicId) {
    const g=run.value
    if (panel.value!=='relic' || g.job===null || !relicChoices(g).includes(id)) return
    g.relics.push(id)
    fieldSound('card')
    g.lastMessage='获得遗物 · '+relics[id].name
    persist(g.relics.length===1 && awaitingLetter(g))
    dismiss()
    focus.value=''
    offerRelic()
  }
  /** 纸鸟是独立的主线互动，读完或主动跳过后才拿到信和铜冠线索。 */
  function receiveLetter() {
    const g=run.value
    if (!paperBird.value || panel.value || conversation.value || question.value) return
    clearMotion()
    focus.value=''
    present([phrase('飞剑',mainStory.letter.paragraphs[0],'case.flyingSword'),...eventDialogue('letter')],{done:()=>{
      give(g,'letter')
      recordStory(g,'letter')
      commit('收到陆长生的遗嘱','book')
    }})
  }
  function takeFlight(key:string) {
    const before=scene.value.floor
    if (!fly(run.value,key)) { notify('尚无已走通的安全路线');return }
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
        if (lines.length) present(lines,{note:'货梯停运 · 去七楼配电室送电',done:close})
        else talk('第七号货梯','停运了。得去七楼配电室送电。','lift')
      } else {
        if (key==='f8.J') {
          const lines=recordStory(g,key)
          if (lines.length) { persist(false,false);present(lines,{done:close}) }
        }
        fieldSound('blocked');notify(reason,1400)
      }
      return
    }
    if (key==='f10.U') {
      const lines=recordStory(g,key)
      persist(false,false)
      talk('下一站 · 襄阳城','北梯有封协查函。第二章尚未开放，可回取证工作室或下楼寻宝。','tower',lines)
      return
    }
    const first=o.target && !g.visited.includes(sites[o.target].scene)
    if (!travel(g,o)) return
    const floor=scene.value.floor
    const arrival:Record<string,string>={
      f5:'七号铺黄钥匙到货',f6:'站台安全 · 留意背后的射线',
      f9:'旧战法就在入口东侧',ring:'回梯可原路返回',home:'取证工作室已解封',
    }
    clearMotion()
    focus.value=''
    fieldSound(from===floor?'enter':floor>from?'ascend':'descend')
    notify(g.lastMessage+(first&&arrival[g.scene]?' · '+arrival[g.scene]:''),1450)
    if (first) g.lastMessage=places[g.scene].paragraphs[0]
    if (g.scene==='home' && g.victory) {
      const box=recordStory(g,'case.box')
      if (box.length) present([phrase('木盒',mainStory.home.paragraphs[0],'case.box'),...box],{done:close})
    }
    persist(from!==floor)
    if (!conversation.value) offerRelic()
  }

  /** 店铺和地图交谈共用话题。只有玩家实际选听才写入本局记录。 */
  function localStories(listen:(parts:Exchange[])=>void) {
    return storyTopics(run.value,focus.value).map(({event,label})=>({label,action:()=>{
      const lines=recordStory(run.value,event)
      persist(false,false)
      listen(lines)
    }}))
  }
  /** 先看物件与收益，选了故事中的动作才把奖励和回忆一起保存。 */
  function explore(offer:Discovery) {
    const g=run.value, site=sites[offer.site]
    const [part]=eventDialogue(offer.event)
    function finish() {
      if (run.value!==g || !at(site)) return
      const message=resolveDiscovery(g,offer.site)
      if (!message) { close();return }
      commit(message,'book')
      // 不自动换装或替玩家学招。只有主动选了跟去，才按导师此时的行程找人。
      const choices:Choice[]=[{label:'再逛逛',action:close}]
      if (offer.kind==='book') {
        const j=g.job!, entrance=tour(g)[j].entrance
        choices.push({label:entrance?'去师父那边':'找'+jobs[j].mentor+'练招',primary:true,action:()=>{
          close()
          select(entrance?sites[entrance].pos:residentPosition(g,mentorKeys[j]))
        }})
      } else {
        const equip=offer.kind==='gear'
        choices.push({label:equip?'看看装备':'分配技能点',primary:true,action:()=>{
          close()
          open(equip?'gear':'skills')
        }})
      }
      present([part],{from:offer.split,note:message,choices,leave:close})
    }
    present([{...part,lines:part.lines.slice(0,offer.split)}],{
      discovery:offer,leave:close,choices:[
        {label:offer.leave,action:close},
        {label:offer.action,primary:true,action:finish},
      ],
    })
  }
  /** 只指一处值得去的地方。回城沿用已走通的飞行路线，拒绝建议不会改变战前状态。 */
  function suggest(offer:Discovery|NonNullable<ReturnType<typeof unreadLesson>>) {
    const g=run.value
    const destination=residentSite(g,offer.site)
    const home=g.scene===destination.scene
    const gate=home?undefined:[...flightNetwork(g)].find(key=>sites[key].scene==='f1')
    const choices:Choice[]=[{label:'待会儿去',action:()=>{}}]
    if (home || gate) choices.push({
      label:home?'带我去看看':'飞回主城看看',primary:true,action:()=>{
        if (panel.value==='defeat') close()
        if (gate) takeFlight(gate)
        if (run.value.scene===destination.scene) select(residentPosition(g,offer.site))
      },
    })
    present([phrase('小穗',offer.clue,undefined,'笑')],{
      discovery:offer,choices,leave:()=>{},
      note:home||gate?undefined:'暂时没有连通的飞行路线，回到主城再来找我。',
    })
  }
  function askSui() {
    const g=run.value
    if (conversation.value || g.battle || question.value || panel.value && panel.value!=='defeat') return
    clearMotion()
    const chat=()=>{
      const key=smallTalkKey(g)
      const first=recordStory(g,key)
      if (first.length) persist(false,false)
      present(first.length?first:eventDialogue(key))
    }
    if (g.job===null) { chat();return }
    const held=unreadLesson(g)
    if (panel.value==='defeat') {
      const offer=held??suggestDiscovery(g,setbackNeed(g))??suggestDiscovery(g,'hold')??suggestDiscovery(g,'study')
      // 只提示脚下或伸手可及的血瓶。留着仍可重试，喝掉复用地图原有结算。
      const bottle=g.hp<stats.value.max && scene.value.sites.find(o=>isBottle(o) && at(o))
      if (bottle) {
        const healing=Math.min(bottleAmount(bottle),stats.value.max-g.hp)
        const choices:Choice[]=[{label:'留着，先不喝',action:()=>{}}]
        if (offer) choices.push({label:'城里有办法吗？',action:()=>suggest(offer)})
        choices.push({label:'喝下血瓶',icon:'potion',hint:'生命 +'+healing,primary:true,action:()=>{
          close()
          act(bottle)
        }})
        present([phrase('小穗',suiPrompts.bottle)],{choices,leave:()=>{}})
      } else if (offer) suggest(offer)
      else present([phrase('小穗',suiPrompts.comfort)])
      return
    }
    const choices:Choice[]=[]
    const seen=new Set<string>()
    for (const [need,label] of [['study','想多学一招'],['hold','有点扛不住'],['strike','总差一点伤害']] as const) {
      const offer=need==='study' && held ? held : suggestDiscovery(g,need)
      if (!offer || seen.has(offer.site)) continue
      seen.add(offer.site)
      const prompt=offer.kind==='practice'?'帮我看看这本书':offer.kind==='point'?'想把招式练得更好':label
      choices.push({label:prompt,action:()=>suggest(offer)})
    }
    if (!choices.length) { chat();return }
    choices.push({label:'陪我聊两句',action:chat})
    present([phrase('小穗',suiPrompts.greeting,undefined,'笑')],{choices,leave:()=>{}})
  }
  /** 只引向当前可达的门或现场。跨层仍使用已经走通的飞行路线。 */
  function followCase(site:string) {
    const g=run.value, dest=sites[site]
    const localDest=dest.scene===g.scene
    const town=dest.scene==='f1'?dest:doorOf(site)
    const target=localDest?dest:g.scene==='f1' && town?town:undefined
    if (target) { dismiss();select(residentPosition(g,siteKey(target)));return }
    const network=[...flightNetwork(g)]
    const gate=network.find(k=>sites[k].scene===dest.scene) ?? (town?network.find(k=>sites[k].scene==='f1'):undefined)
    if (gate) {
      takeFlight(gate)
      if (!panel.value) select(residentPosition(g,siteKey(g.scene===dest.scene?dest:town!)))
    } else if (scene.value.floor===1 && sites[g.scene+'.X']) {
      dismiss()
      select(sites[g.scene+'.X'].pos)
    } else notify('还没有连通的飞行路线 · '+caseLocation(site))
  }
  function caseTopics():Choice[] {
    const list:Choice[]=pendingSteps(run.value).filter(t=>t.site===focus.value).map(t=>({
      label:t.label,icon:t.c.icon,hint:t.c.title,action:()=>investigateCase(t),
    }))
    const extra=reunionAt(run.value,focus.value)
    if (extra) list.push({label:extra.title,icon:'sui',hint:'街头偶遇',action:()=>present([extra])})
    return list
  }
  function investigateCase(t:CaseStep) {
    const g=run.value, {c,site,part}=t
    if (!local.value || focus.value!==site || !caseSteps(g,c).some(s=>s.part===part)) return
    dismiss()
    const event=c.id+'.'+part
    const read=(suffix:string)=>eventDialogue(c.id+'.'+suffix)
    const question=()=>present(read('ask'),{
      leave:close,choices:c.options.map((label,i)=>({label,action:()=>{
        if (i!==c.answer) {
          present(read('hint'),{choices:[{label:'再推一遍',action:question},{label:'回去看证据',action:()=>open('journey')}],leave:close})
          return
        }
        recordStory(g,event)
        const result=recordStory(g,c.id+'.solve')
        commit('推理成立 · '+caseLocation(c.check[0]),'book')
        present(result,{note:caseLocation(c.check[0])+' · '+c.check[1],done:close})
      }})),
    })
    if (part==='ask') { question();return }
    if (part==='end') {
      const item=finishCase(g,c)
      if (!item) return
      const note='获得'+item.name+' · 找'+jobs[g.job!].mentor+'学习'+skills[g.job!][item.skill!].name
      commit(note,'book')
      present(read('end'),{note,choices:[
        {label:'收好教材',icon:item.icon,action:close},
        {label:'查看案卷',primary:true,action:()=>open('journey')},
      ],leave:close})
      return
    }
    recordStory(g,event)
    commit(undefined,'book')
    const next=caseSteps(g,c)
    present(read(part),{note:part==='visit'?undefined:next.length===1?caseLocation(next[0].site)+' · '+next[0].label:
      c.title+' · 已取证 '+(3-next.length)+'/3 · 详见探索线索',done:close})
  }
  /** 普通人物的闲聊可以接着选，调查物保留一次性的教材与线索提示。 */
  function visit(o:Site,opening:Exchange[],residentIcon?:string) {
    const g=run.value,key=siteKey(o)
    const page=residentIcon?chats[residentId(key)]:undefined
    const hello=phrase(page?.title??o.title,dialogue(g,key,firstMeeting.value),residentIcon??siteArt(g,o))
    const material=g.job===null?undefined:lessonAt(g.job,key)
    // 首次调查直接进入短对白。教材去向放在末句旁，避免重复读说明和奖励。
    const lines=opening.length ? opening : [hello]
    const note=material && has(g,material.id) ? material.name+' · 交给'+jobs[g.job!].mentor : undefined
    const choices:Choice[]=[]
    function listen(parts:Exchange[]) {
      const replies:Choice[]=[...caseTopics(),...localStories(listen),...choices]
      const offer=discoveryAt(g,key)
      if (offer) replies.unshift({label:offer.topic,hint:offer.name,action:()=>explore(offer)})
      const options=replies.length?{choices:[...replies,{label:'告辞',action:close}],leave:close}:{done:close}
      present(parts,{...options,note:parts===lines?note:undefined})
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
        commit(msg,g.removed[o.id]?'unlock':'blocked')
        return
      }
      ask(o.title,'消耗 1 把'+items[o.kind].name+'，开启后剩余 '+(g.bag[o.kind]-1)+' 把。','确认开门',()=>{
        if (!at(o)) return
        const message=unlock(g,o)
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
      const treasure=treasures(g).find(t=>t.key===key && t.found)
      if (message && treasure) remember(g.storyLog,'treasure.'+treasure.item)
      const cue=o.kind==='key'?'key':o.kind==='chest'?'chest':o.kind==='gold'?'coin':o.kind==='skill'?'book':'take'
      if (message) commit(message,cue)
      focus.value=''
      return
    }
    if (o.kind==='secret') {
      if (key==='f4.w') {
        g.flags[key]=true
        remove(g,o)
        // 松砖只开一次。没听完的回忆，之后还可以在法阵旁选听。
        const opening=recordStory(g,'f4')
        commit('你推开松砖，旧牢房露出一条缝','lever')
        visit(o,opening)
      } else if (!g.flags[key]) {
        g.flags[key]=true
        const secret=key==='f1.H'?'八号军需旧铺':key==='f3.R'?'地下军械库':'寄存室'
        commit('发现'+secret+' · 再点进入','lever')
      } else changeScene(o)
      return
    }
    if (o.kind==='stairs' || o.kind==='building') { changeScene(o);return }
    if (key==='f1.C' && (g.job===null || awaitingLetter(g))) {
      talk('倒扣的铜冠','「哎，还没熟呢！」奥古斯拍开你的手，又塞给你一小块焦边。','case.crown')
      return
    }
    if (key==='f1.C' && !has(g,'writ') && has(g,'letter')) {
      g.pending='crown'
      commit(undefined,'lever')
      dramatic('crown')
      return
    }
    if (o.kind==='switch') {
      const power=key==='f7.L'
      if (g.flags[key]) { notify(power?'供电已经恢复':'西侧回梯已开启');return }
      ask(o.title,power?'恢复货梯和北梯供电，七号铺也会收到新货。':'抬起门闩，打通遗址与八层展柜之间的双向回梯。',power?'送电':'开启',()=>{
        if (!at(o)) return
        if (power) {
          g.pending='power'
          commit(undefined,'lever')
          dramatic('power')
        } else {
          g.flags[key]=true
          g.flags.latch=true
          commit('回梯已开启','lever')
        }
      })
      return
    }
    if (key==='f3.J' && !residentPresent(g,key)) {
      talk('空军盔','咕叽把军盔刷得锃亮。回魔王城，去七号铺旁找它吧。','hat')
      return
    }
    // 调查会写入标记，先记下这次是否为初见，供人物和河灯台展示不同回应。
    firstMeeting.value=!g.flags[residentId(key)]
    // 咕叽在初见后回城，本次交谈仍使用调查前的人物和话题。
    const residentIcon=o.kind==='npc' && residentPresent(g,key)?siteArt(g,o):undefined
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
    else if (g.job===null && o.kind==='service') talk(o.title,'先找老师签个名。放心，给你留着呢。','scroll')
    else if (g.job===null) visit(o,opening,residentIcon)
    else if (key==='shop.T') open('forge')
    else if (key==='inn.I' || venues[key]) {
      const serve=()=>key==='inn.I'?open('inn'):goShop(venues[key])
      if (opening.length || o.kind==='npc' && firstMeeting.value) {
        const lines=opening.length?opening:[phrase(o.title,dialogue(g,key,true),siteArt(g,o))]
        present(lines,{done:serve})
      } else {
        serve()
        if (o.kind==='npc') void voice.play({speaker:o.title,words:dialogue(g,key)})
      }
    }
    else visit(o,opening,residentIcon)
  }
  function select(pos:number, pressedInMotion=false) {
    if (panel.value || question.value || run.value.battle) return
    const g=run.value, s=scene.value
    const wasMoving=walking.value || pressedInMotion
    clearMotion()
    const o=siteHere(g,s,pos)
    if (scouting.value) {
      if (o && isEnemy(o)) {
        const id=siteKey(o)
        if (!scouted(id)) {
          g.flags['scouted:'+id]=true
          persist(false,false)
        }
        fieldSound('book')
        inspectEnemy(id)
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
    if (k==='f1.C' && !has(g,'writ')) return has(g,'letter')?'点选调查，开启北门':'好香，底下好像藏着什么。'
    if (k==='f1.F') return '购买武器、钥匙或回收旧装备'
    if (k==='f1.I') return '付费住宿，恢复全部生命'
    if (k==='f1.B') return '购买食品'
    if (o.kind==='switch') return g.flags[k]?'已开启':k==='f7.L'?'在旁边操作，接通货梯与北梯电源':'在旁边操作，打通 8F 回梯'
    if (isDoor(o)) return '相邻开启 · 需要 1 把'+items[o.kind].name
    if (o.kind==='stairs' || o.kind==='building') return blocked(g,o) || ''
    return ''
  }
  function goShop(name:string) {
    venue.value=name
    open('shop',true)
  }
  // 只从普通探索返回工作室，保留内存中的进度，不重新读档或触发公会开场。
  const canReturnToTitle=computed(()=>import.meta.env.MODE!=='camp' && !atTitle.value && !run.value.battle && !run.value.pending)
  function returnToTitle() {
    if (!canReturnToTitle.value) return
    dismiss()
    atTitle.value='resume'
  }
  function begin() {
    voice.stop()
    if (atTitle.value==='new') {
      openingTitle.value=true
      fieldSound('chapter')
      return
    }
    atTitle.value=false
  }
  function enterChapter() {
    if (!openingTitle.value) return
    openingTitle.value=false
    atTitle.value=false
    // 新局先见委托人。直接找导师的玩家也能听到他的嘱托。
    const opening=recordStory(run.value,'hall.E')
    if (opening.length) atDesk([phrase('冒险者公会',mainStory.hall.paragraphs[0],'register'),...opening])
    persist()
  }
  onMounted(()=>{
    if (atTitle.value) return
    // 军营独立试玩跳过拜师，首次显示候选前也要保存本局种子。
    if (!initial && import.meta.env.MODE==='camp') persist()
    resume(true)
  })
  onBeforeUnmount(stopTimers)
  return { atTitle,begin,openingTitle,enterChapter,roster,returnToTitle,canReturnToTitle,run,book,prefs,mapLabels,scene,job,stats,progress,freePoints,levelPreview,objective,panel,toast,levelNotice,warning,trail,walking,
    firstMeeting,returning,...theatre,atDesk,localStories,caseTopics,followCase,paperBird,receiveLetter,voice,
    focus,selected,local,enemyId,preparing,item,venue,question,fight,stage,bars,battleImpact,playing,paused,royal,finishRoyal,archiveRevision,
    open,close,ask,askSui,confirmAction,commit,mark,select,act,at,describe,clearMotion,
    saveGame,loadGame,restart,prepareRetry,chooseJob,chooseRelic,scouting,toggleScouting,scouted,inspectEnemy,challenge,skip,pause,
    takeFlight,refundablePoints,respec }
}
