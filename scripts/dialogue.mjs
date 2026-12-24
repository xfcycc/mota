import { acting, pronunciation as readingsById } from './case-directions.mjs'
import { extraBeats, extraReadings } from './extra-directions.mjs'
import { cast, guards, firstPass, track, partOf, rate, sampleFiles, samples, sessionNote, exportProduction, voicedCase } from './recording.mjs'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// 只从游戏内容导出对白。没有网络请求、音频生成或扣费步骤。
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const server = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})
const load = name => server.ssrLoadModule('/src/chapter/' + name + '.ts')
const { storyEvents, eventDialogue, chats, mainStory } = await load('content/dialogue')
const { apprenticeship, selectedScenes } = await load('content/cast')
const { jobs, mentorKeys } = await load('content/jobs')
const { preferences, tours, directionsFrom, returnToTeacher } = await load('content/outings')
const { courses, teacherHint } = await load('content/lessons')
const { deskQuestions } = await load('introductions')
const { suiPrompts, places } = await load('cityStories')
const { perform } = await load('conversation')
const { freshRun, heroineName } = await load('model')
const { dialogue } = await load('residents')
await server.close()

const selected = new Map()
const second = JSON.parse(await readFile('src/chapter/voice/second/manifest.json','utf8'))
for (const lines of selectedScenes()) {
  const group = {}
  for (const line of lines) selected.set(line,group)
}
const emotions = ['自然','笑','惊讶','认真','生气','害羞','窘迫','难过']
const names = {'你':heroineName,'小时候的你':'童年'+heroineName}
// 表演说明与纠音只给制作人员看，不进字幕和朗读正文。
const beats = {
  '002':'贝蒂掀开赔偿单，女主已经伸手拿钱。陆长生在掌心写三笔。小穗学着在自己手上写，谁也没当这是遗言。',
  '005':'小穗还拿舌尖往剑上凑。女主认出血，语气收紧，手心托住剑尖。宁宁和教官分别对应信里两个不同的代词。',
  '008':'隔着纸鸟的传声片，沈鸢想把女主连桌子一起抬走。听完六个鉴定员的意见，女主才露出一点笑。',
  '015':'留影停在出剑那一刻。先看宁宁，再看铜冠里陆长生绷紧的左手。让听的人自己反应过来。',
  '016':'宁宁始终盯着自己的手。小穗照着做了一遍，记住先松开剑、再摸无名指的顺序。',
  '017':'沈鸢给出危险的上级命令，等女主提供一个可以推脱的理由。小穗突然意识到自己说漏了嘴。',
  '019':'要走了，小穗把夏弥叫住。她扎好辫子，才肯把人放走。',
  '030-2':'督军先问老白的闺女。两人蹲下看清铜片上的编号，广场上小穗说过的那句话再次响起。',
  '040-2':'小穗从第三版教材里找到签名。夏弥试着对楼上喊了一声。',
  '049':'小穗亲手塞住两头的传声管。女主突然把声音放小，留意周围有没有第四个人。',
  '058':'五楼守将向她伸出手，重复只在四楼出现过的赌约。女主佯装忘了，等他说出藏钱的准确位置。',
  '068-2':'巡察长说「我听见了」时仍然很平静。让这一句落下来，再收场。',
  '076':'薄片里同一句教学口令反复卡住。小穗起初只是在数灯，突然数不下去了。',
  '077':'停在宁宁挠鼻子的细节上。女主听完才把一直抵住白闸的手拿开。',
  '091-2':'教官先说想起太阳的温度，再平静承认他想永远留下宁宁的手。女主听懂了，不替他找理由。',
  '101-2':'断旗统领颈后的铜片折断。女主把证件迎光递给小穗。小穗不接最后那句逃跑的命令。',
  '109':'王铠在长廊尽头起身。女主把假证别在胸前。红门合上，小穗沿侧廊靠近石柱。切战斗。',
  '109-2':'盾碎。镜头退回十楼。小穗抛出赌金，借他伸手接钱的空当把红线兜上左腕。勇者换成双刃。回到战斗。',
  '109-3':'铠甲放出最后的命令，火线扑向假证后熄灭。勇者佯装摸戒指，小穗压住线头。剑真的松开时，她猛拉空心钉。退路截断，剑锋转向柱后的小穗。女主斜插到两人中间，接回第三阶段。',
  '109-4':'致命招式已命中。勇者以剑撑地。女主承认他的功绩，最后半句很轻。镜头切回长廊，女主的攻击击碎胸前母版，金币滚到小穗脚下。没有掌声。',
  '110':'小穗先看手，再看脸。女主暂时不掩饰，声音和手一样发颤。',
  '111':'小穗以为要挨骂。女主第一次承认自己看漏了。末句是认真向搭档交底。',
  '114':'沈鸢在另一头数赔偿单。女主试着让小穗分摊，听到她叫老大才有了平时的笑意。',
  '116':'小穗护住账本。念到称号时很郑重。女主往下读，最后几字放慢。',
  '117':'把「有人说你叫什么」说得很平常。女主把笔帽咬下来，签完才抬头。',
  '121':'木盒打开，三串糖葫芦真的都在。念完私信，停在照片的最后一排，女主的手摸向放大镜。',
  'meet0.0':'女主和桐人一人拿着对方的东西。小穗比两个当事人先发现。',
  'meet1.1':'伊蕾娜还在解释代买，女主已经开始数油纸里的第七个奶油卷。',
  'meet2.2':'阿库娅得意地净化了证物。小穗努力把话说得委婉一点。',
  'meet3.3':'骑士清点烤串，像核对哨兵。提到陆先生付过钱时，两个姑娘同时放心。',
  'knot.shadow':'两人凑近走马灯。小穗比划得正起劲，女主忍着笑翻过灯皮。',
  'knot.loop':'小穗正经教老大捆人，女主边学边逗她。',
  'knot.well':'小穗有了新发现，女主第一反应是拉住她。最后一句像在给自己的手艺找理由。',
  'knot.sugar':'先不服气，再试着挪糖盘。小穗认出自家窗户时惊喜地抢话。',
  'knot.ferry':'江边风大，两人低头拼纸。最后那句故意系鞋带，是说给老大一个人听的。',
  'sui.braid':'小穗起初还觉得发夹好看，瞥见编号才明白怎么回事。',
  'sui.pocket':'小穗把嗓门压低，女主等她翻出沈鸢的欠条。',
  'sui.mend':'小穗一边收针一边说起证人。女主赶紧回头找那朵花。',
  'sui.height':'小穗小时候已经识破了老大的把戏。女主听到裤腿的灰，笑着认输。',
  'sui.sound':'小穗说的是她每天都会看见的小事。用轻松的口气把老大说得一愣。',
  'sui.home':'女主把问题问得很轻。小穗说怕，停一停才让对方听懂，她怕的是独自回家。',
  '009':'沈鸢报出年纪。女主听到烤摊便不再开玩笑，尾句要赶在物证被擦掉以前。',
  '018':'沈鸢递封存令。女主嘴上问地方，心里已经在算拆掉守将的代价。',
  '030':'夏弥像问路一样搭话，督军仍照着旧命令守门。',
  '040':'一句借路，监守就听出了老街坊的口气。',
  '049-2':'对手还在计较发梢。记住藏钱的位置，第三块砖到五楼再揭穿。',
  '058-2':'女主把赌约变成证词。问到陆长生时，守将第一次没有马上回答。',
  '068':'照着车站的规矩报处罚，最后一句用四楼追债的语气。',
  '075':'机器又一次叫出死者名字。直到报第二位操作员时，女主才停手。',
  '075-2':'一柄小剑插回凹槽。小穗想知道陆爷爷是否早就安排好了自己的死。',
  '078':'先是笑话，读到烧穿的地方慢下来。给小穗留出想一想的空隙。',
  '091':'隔着柜子说话。女主早已看到了露出来的留声片。',
  '101':'两个人都在装作让步。最后一句故意把证亮给对方看。',
  '102':'站在灯窗边辨认楼下蓝伞的颜色，警官从传声片里插进来。',
  '103':'小穗舍不得糖摊从街上消失，说到臭豆腐时故意换成平常的口气。',
  '104':'听沈鸢把公事说完，给最后的叮嘱留半拍。',
  '105':'借口不要帮手，实则担心带着真证的人进门。',
  '106':'一个人念簿子，一个人看空格。最后想起笔，像是去办小事。',
  '107':'放低音量，别让铜铃真响。用一句自嘲带过去。',
  '108':'两个人躲在柱子后比对图纸，小穗讨绳子，女主早就备好了。',
  '112':'沈鸢听见女主开玩笑还不放心，直到小穗告状才松一口气。',
  '113':'刻意留在宁宁能自己挑葱的小事上，随后两人熟练地商量通报。',
  '115':'看见椅背上的小字，两人只想赶快溜。',
  '119':'宁宁拿回自己的手。窗边两个人都只说给对方听。',
  '120':'警官按着落款追问。小穗抢先替老大收拾行李，像是已经练过好几次。',
  'desk.0':'贝蒂接着公会早上的话头，像在问她想吃哪份早点。',
  'desk.1':'改主意时单独触发。笑着嗔怪一句，留给玩家重新选择。',
  ...extraBeats,
}
const readings = [
  [/陆长生/,'陆长生 lù cháng shēng'], [/沈鸢/,'沈鸢 shěn yuān'], [/宁宁/,'宁 níng'],
  [/按.*印|官印/,'印 yìn'], [/剑格/,'格 gé'], [/侦探/,'侦 zhēn'], [/夹在|夹着/,'夹 jiā'],
  [/摁/,'摁 èn'], [/学费.*还|还清|还给她|还回去/,'还 huán'], [/空心钉/,'钉 dīng'], [/空着的/,'空 kòng'],
  [/得看|得先|得自己|得把|得找|得留|得去|得有|得等|得还|得问|得在/,'得 děi'],
  [/系好|系上|系鞋|系红线|系根带子/,'系 jì'], [/会长|馆长|长大|长高|再长一点/,'长 zhǎng'], [/一行|这行|那行|两行/,'行 háng'],
  [/这么点长|小指头长|长头发/,'长 cháng'], [/老少一个角/,'老少一个角 lǎo shǎo yí ge jiǎo'],
  [/量量|量的/,'量 liáng'], [/当缰绳/,'当 dàng'], [/一条缝/,'缝 fèng'], [/落下的那颗/,'落 là'],
  [/扎头发/,'扎 zā'], [/扎了手|不扎/,'扎 zhā'], [/还他|还一剑|肯定还/,'还 huán'],
  [/面包得分|都得搬|也得打|非得敲|也得付|得他去|还得挨|得腾出|都得陪|我得用/,'得 děi'],
  [/得了人|得了怪/,'了 liǎo'], [/卷旧战法/,'卷 juàn'], [/行李|行军/,'行 xíng'],
  [/拓纸|拓下|拓来|拓一份/,'拓 tà'], [/校准/,'校 jiào'], [/重甲/,'重 zhòng'],
  [/阿栎/,'栎 lì'], [/小穗/,'穗 suì'], [/数了|数数|再数|数呀|数一/,'数 shǔ'],
  [/朝南|朝城|朝公会|朝里/,'朝 cháo'], [/扇子/,'扇子 shàn zi'], [/扇风/,'扇风 shān fēng'], [/扇窗|扇门/,'扇 shàn'],
  [/还给你留/,'还 hái'], [/奶油卷/,'卷 juǎn'], [/一模一样/,'模 mú'], [/烫着|睡着|碰着/,'着 zháo'],
]
// 首期按整个事件连录，遇到选项或战斗切换另起一组。补录沿用原精选的连续对话。
const scenes = []
const priority = firstPass(jobs)
const firstLine = new Map()
function scene(group,id,title,lines,event=id) {
  const first = priority.includes(event)
  const sample = sampleFiles[id]
  const script = lines.map(({speaker,words,expression,source},index) => {
    const lineId = id+'.'+(index+1)
    const selectedPart = selected.get(source)
    if (selectedPart) selectedPart.id ??= lineId
    if (first && !firstLine.has(event)) firstLine.set(event,lineId)
    const block = first ? firstLine.get(event) : selectedPart?.id
    // 署名只显示在画面里，录音从其后开始。角色栏的名字也不读。
    const take = words.replace(/^\{姓名\}[。，]/u,'')
    const guidance = readingsById[lineId] ?? extraReadings[lineId] ??
      (first?'':readings.filter(([test])=>test.test(take)).map(([,hint])=>hint).join('、'))
    const tone = emotions[expression] ?? '自然'
    const match = sample && index+1>=sample[2] && index+1<=sample[3]
    return {
      id:lineId, speaker, words, take, block, tone, pronunciation:guidance, evidence:source?.evidence,
      size:(take.match(/[\u4e00-\u9fff]/gu) ?? []).length,
      ...(block ? { ...track(speaker,lineId),acting:acting[lineId]??tone,
        sample:match ? sample[0] : undefined } : {}),
    }
  })
  // 与游戏一致，整段原角色和原文全部匹配时才算已发行。
  const installed=script.length && script.every(l=>second[l.id]?.[0]===l.speaker && second[l.id][1]===l.words)
  const phase = first?1:installed?3:script.some(l=>l.block)?2:0
  const variant = id.match(/^(?:meet|betty\.|accept\.)(\d)(?:\.(.+))?$/)
  const route = variant ? jobs[+variant[1]].title+' · '+jobs[+variant[1]].mentor+
    (variant[2]==='pitch'?' · 追问':variant[2]&&variant[2]!==variant[1]?' · 原本找'+jobs[+variant[2]].mentor:'') : ''
  const direction=beats[id] ?? (id.startsWith('betty.')?'贝蒂写便笺。念去处稍慢，描述外貌时要让人有画面。':
    id.startsWith('accept.')?'先听邀请，等玩家点选回应。接话后才赠礼，三句分别切条。':undefined)
  scenes.push({group,id,event,title,phase,route,direction,lines:script})
}
function single(group,id,title,speaker,words,expression=0) {
  scene(group,id,title,[{speaker,words,expression}])
}
const types = {knot:'城南发现',sui:'同行私语',betty:'公会与拜师'}
for (const event of storyEvents) {
  for (const part of eventDialogue(event)) {
    const no = parseInt(part.cue,10)
    const mystery=event.startsWith('file')
    if (mystery && voicedCase(part.lines)) {
      const block={id:part.cue+'.1'}
      for (const line of part.lines) selected.set(line,block)
    }
    const group = types[event.split('.')[0]] ?? (mystery?'十界奇案':event.startsWith('elective')?'师门散课':event.startsWith('mentor') && event.includes('.') ? '师徒授课'
      : event.startsWith('meet') ? '导师相遇' : no<=21 || no===57 || no===118 ? '主城故事'
      : no>=102 ? '王座与结局' : '塔内故事')
    scene(group,part.cue,part.title,perform(part),event)
  }
}
for (const [key,page] of Object.entries(chats)) {
  const group = /^f[2-9]\./.test(key)?'塔内闲聊':'街坊闲聊'
  for (const [i,part] of page.exchanges.entries()) {
    scene(group,'chat.'+key+'.'+i,page.title+' · '+part.title,perform(part))
  }
  const variants = mentorKeys.includes(key) ? [2] : [0,1]
  for (const i of variants) single('问候与回访','hello.'+key+'.'+i,page.title+' · '+['初遇','再会','结案后'][i],page.title,page.paragraphs[i])
  const crowned = dialogue({...freshRun(),victory:true},key)
  if (!page.paragraphs.includes(crowned)) single('问候与回访','king.'+key,page.title+' · 结案后',page.title,crowned)
}
deskQuestions.forEach((w,i)=>single('公会与拜师','desk.'+i,i?'改主意':'挑老师','贝蒂',w,1))
for (const [i,job] of jobs.entries()) {
  const teacher = job.mentor
  scene('公会与拜师','accept.'+i,apprenticeship[i].title,perform(apprenticeship[i]))
  for (const [tag,w] of Object.entries({再会:preferences[i].again,邀请:preferences[i].offer,上课:job.motto})) {
    single('问候与回访','welcome.'+i+'.'+tag,teacher+' · '+tag,teacher,w)
  }
  const stops = new Set(tours.map(t=>t[i]))
  for (const [j,stop] of [...stops].entries()) single('问候与回访','walk.'+i+'.'+j,teacher+' · '+stop.where,teacher,stop.line)
  for (const [j,other] of jobs.entries()) {
    if (i===j) continue
    const clue = other.mentor+'在'+tours[0][j].where
    single('指路与教学','route.'+i+'.'+j,'替'+other.mentor+'指路',teacher,directionsFrom(i,clue),1)
    single('指路与教学','return.'+i+'.'+j,'转告 · '+other.mentor,teacher,returnToTeacher(i,other.mentor))
  }
  for (const next of [...courses[i].slice(1).filter(c=>!c.id.startsWith('case')),undefined]) {
    single('指路与教学','teach.'+i+'.'+(next?.id??'end'),next?.name ?? '结课',teacher,teacherHint(i,next,false))
  }
}
for (const [site,p] of Object.entries(places)) single('问小穗','clue.'+site,p.where,'小穗',p.clue,1)
const occasions = {greeting:'随时说话',comfort:'战败后',unread:'带着书找师父',bottle:'伸手可及的药'}
for (const [key,w] of Object.entries(suiPrompts)) single('问小穗','sui.'+key,occasions[key],'小穗',w,key==='comfort'||key==='bottle'?0:1)

// 全文章回提供给离线剧本。录音顺序另排，保证四条路线独立，场次内不拆散上下句。
const bookTitle = (await readFile('docs/ember-kingdom/dialogue/main.md','utf8')).split('\n')[0].replace(/^#\s+/,'').trim()
const chapters = new Map(Object.values(mainStory).flatMap(page=>
  page.exchanges.map(part=>[part.title.split('　')[0],page])))
const intros = Object.fromEntries(Object.entries(mainStory).map(([k,p])=>[k,{title:p.title,paragraphs:p.paragraphs}]))
for (const s of scenes) {
  s.chapter=chapters.get(s.id)?.key
  if (s.phase) {
    s.part=partOf(s)
    s.sessionNote=sessionNote[s.id]
    s.priority=s.phase===3?'第二期':s.phase===2?'补录':/^(10[2-8]|119|120|121)$/.test(s.id)?'调查与彩蛋':'主案与拜师'
  }
}
const reading = [...scenes.filter(s=>s.chapter).sort((a,b)=>a.id.localeCompare(b.id)),...scenes.filter(s=>!s.chapter)]
const production = [
  ...priority.flatMap(event=>scenes.filter(s=>s.event===event)),
  ...scenes.filter(s=>s.phase===3),
  ...scenes.filter(s=>s.phase===2),
]
const data=JSON.stringify({heroineName,names,bookTitle,intros,cast,guards,rate,
  order:production.map(s=>s.id),scenes:reading}).replaceAll('<','\\u003c')
const tpl=await readFile('scripts/dialogue.html','utf8')
const art=await readFile('src/chapter/art/first-trip.webp','base64')
const audio=JSON.stringify(await samples())
await exportProduction({production,names,bookTitle})
await writeFile('preview/ember-dialogue.html',tpl.replace('__DUO__',()=>art).replace('__LINES__',()=>data).replace('__CLIPS__',()=>audio))
