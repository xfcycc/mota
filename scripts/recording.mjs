// 编排和导出配音台本。游戏按事件、句序、说话人和原文校对正式音频。
import { mkdir, readFile, writeFile } from 'node:fs/promises'

export const cast = {
  你:['A · 纯净女声','聪明，心里有数。嘴快，遇到真危险反而压低声音。结案后才让小穗听见她发抖。'],
  小穗:['B · 软萌童声','把「老大」当熟人间的招呼。越紧张话越碎，发现破绽时反而很稳。'],
  贝蒂:['B · 暖心学姐','手里还在写，嘴上已经回了半句。跟两个熟人算账，话里带笑。'],
  桐人:['B · 冷酷哥哥','教剑时短促专注，想让人留下来时不太好意思开口。'],
  伊蕾娜:['清甜女声','客气、有自信。证据摆到跟前，先停一下再若无其事地找补。'],
  阿库娅:['C · 调皮公主','爱抢话，等掌声时留空。看见伤口先关心人，处理完再邀功。'],
  阿尔托莉雅:['B · 英气飒姐','稳、直。说到分午饭和护人时一样认真。'],
  陆长生:['A · 慈祥爷爷','像街坊一样跟孩子赊糖。信件仍用本人声线，交代后事时收住笑，末尾惦记那坛酒。'],
  沈鸢:['A · 清冷女主','说话利落，想训人又要靠她破案。问平安时先听小穗回答，才重新公事公办。'],
  宁宁:['A · 灵动甜妹','十二岁，低声，压住哭。两次「往前走」后一句更轻。与小穗的活泼区分开。'],
  莱因哈特:['A · 清亮男声 Pro','有过很长时间的耐心。人格接管时保留教剑的节奏。临终只剩一个想得到答案的人。'],
  御坂美琴:['直爽女大','好胜，讲电路时笃定，提到青蛙才会露出慌张。'],
  黄蓉:['明媚女声','说话带笑，知道得比夏弥早一点，愿意等小穗说完。'],
  露西亚:['优雅女声','把每个数字念清楚，越心虚越客气。'],
  韩立:['优柔公子','谨慎，不多解释。用厉先生的化名时仍是同一人。'],
  孙悟空:['猴哥 · 青年情景演绎','急性子，平时自在。三句面具录音用同一声线，像舞台谢幕。'],
}

// 同一个人格在不同载体上说话。保留原说话人作字幕、切条与后期处理的依据。
const aliases = {小时候的你:'你',陆长生的信:'陆长生',陆长生的留声:'陆长生',留声片:'莱因哈特',王座铠甲:'莱因哈特',厉先生:'韩立',记忆面具:'孙悟空'}
// 案件中只选声部齐全的整场对戏，居民参与的段落整段保留字幕。
export function voicedCase(lines) {
  return lines.every(({speaker})=>Object.hasOwn(cast,aliases[speaker]??speaker))
}
export const guards = {
  北闸督军:'严厉大叔',双灯监守:'孤傲公子',王库典狱长:'严肃大叔',重甲卫兵乙:'厚实男声',
  铁轨巡察长:'沉稳解说 Pro',炉心:'冷酷女生',重甲卫兵丙:'正直哥哥',断旗统领:'雄厚配音',
}
const note = {
  北闸督军:'听见老白家的喜讯，忍不住得意。',
  双灯监守:'听到借路的回答，口吻变成熟悉的老街坊。',
  王库典狱长:'故作随意，记住赌金的尾音。与五楼连着审听。',
  重甲卫兵乙:'一开口就接上四楼的赌约。保留嗓音的颗粒感。',
  铁轨巡察长:'报站腔在说到金币时突然消失。承认听见喊停时不提高音量。',
  炉心:'冷静报出第二个操作员，不模仿勇者。',
  重甲卫兵丙:'只说一道拦阻命令，和后面留声片里的两人区分。',
  断旗统领:'只剩最后一条路，说话已接近勇者本音。',
}
export const sampleFiles = {
  '002':['陆长生 · A','voice-casecast/lu-A.mp3',5,7],
  '008':['沈鸢 · A','voice-casecast/shen-A.mp3',3,5],
  '016':['宁宁 · A','voice-casecast/ning-A.mp3',1,3],
  '109-4':['莱因哈特 · A','voice-casecast/lai-A.mp3',1,5],
  '019':['小穗 · B','voice-sui/B.mp3',1,5],
}

// 对戏组用于表演连续性；录音时可以按场景和音色换组，不拆开提问和回答。
export const sessionNote={
  '015':'勘验分三段录。015–016 留影与问话，017–018 隐藏证人，019 出门前扎好辫子。',
  '076':'076、077、078 按播放片、拉白闸、翻油纸分段。先录干声，留声片另做处理。',
  '110':'110–111 两人独处，112–114 沈鸢接线，115–117 回到两个人。按这三段录，末段不插旁白。',
  'chat.hall.D.2':'七人串场。先录前五句，夏弥、小穗、贝蒂和阿尔托莉雅接第六至九句。第二段起句前给夏弥留半拍。',
}

export function track(speaker,id) {
  const shell = guards[speaker]
  const viaHero = shell && /^(049(-2)?\.|058(-2)?\.|068\.3|068-2\.|101\.)/.test(id)
  const member = aliases[speaker] ?? speaker
  const voice = viaHero ? cast.莱因哈特[0] : shell ?? cast[member][0]
  const fx = shell ? (viaHero?'教官借声 · ':'守将本音 · ')+note[speaker] :
    ({陆长生的信:'本人读信 · 近讲',陆长生的留声:'旧录音 · 轻窄带',留声片:'教官原声 · 旧记录卡顿',
      王座铠甲:'勇者声线 · 头盔共鸣',莱因哈特:'勇者原声',小时候的你:'童年声线'})[speaker] ??
    (speaker==='沈鸢' && /^(005|008|009|077|102|103|104|105|112|113|114|120)\./.test(id)?'传声片 · 轻窄带':'')
  return {member,voice,fx}
}

// 事件按游戏触发逻辑分组；四个互斥职业的推荐、初见、确认分别录制。
export function firstPass(jobs) {
  const opening=['hall.E','desk.0','desk.1']
  const teachers=jobs.flatMap((_,j)=>['betty.'+j,'meet'+j+'.'+j,'accept.'+j])
  const trail=[]
  for(let f=2;f<=9;f++) {
    trail.push('f'+f+'.before','f'+f+'.after')
    if(f===7)trail.push('power')
  }
  return [...opening,...teachers,'letter','crown',...trail,
    'f10','f10.L','f10.I','lock','f10.T','f10.O','f10.R',
    'f10.before','case.shatter','case.decree','case.kneel','throne','window','f10.U','case.box']
}

export function partOf(s) {
  if (s.phase!==1) return s.group
  if (/^109/.test(s.id)) return '10F · 四幕决战'
  if (/^11[0-7]$/.test(s.id)) return '10F · 战后结案'
  if (/^119$|^12[01]$/.test(s.id)) return '案后 · 窗边、北梯与木盒'
  if (/^10[2-8]$/.test(s.id)) return '10F · 现场调查'
  if (s.id==='002'||s.id.startsWith('desk.')) return '1F · 柜台与委托人'
  if (!s.chapter) return '1F · 四条拜师路线'
  if (s.id<'022') return '1F · 接案与勘验'
  if (s.id<'050') return '2F–4F · 手势与赌约'
  if (s.id<'069') return '5F–6F · 口供与凶器'
  if (s.id<'082') return '7F · 炉心与分离机'
  return '8F–9F · 留声与设局'
}

// 三次试音的文字与余额变化，只用来估算，实际报价以即梦为准。
export const rate=(17+9+17)/(263+150+186)
const chars=lines=>lines.reduce((n,l)=>n+l.size,0)
const groups=lines=>new Set(lines.map(l=>l.block)).size
const tally=lines=>groups(lines)+' 组 · '+lines.length+' 句 · '+chars(lines).toLocaleString('zh-CN')+' 字'

/** 录音正文只含实际要说的话。导出清单独立保留署名、演员、音色、读音及后期指示。 */
export async function exportProduction({production,names,bookTitle}) {
  const name=r=>names[r]??r
  const lines=production.flatMap(s=>s.lines.filter(l=>l.member).map(l=>({...l,scene:s})))
  const first=lines.filter(l=>l.scene.phase===1),extra=lines.filter(l=>l.scene.phase===2)
  const second=lines.filter(l=>l.scene.phase===3)
  const titles=['','首期','补录','第二期']
  const heading='异常侦探见闻录 · '+bookTitle
  const md=[
    '# '+heading+' · 配音定稿','',
    '**首期**　'+tally(first)+'　　**第二期**　'+tally(second)+'　　**未录**　'+tally(extra),'',
    '首期以即梦 Seed Audio 1.5 的 C 版整场对戏为主。019 与 109-4 沿用已选样片。二、三楼采用同音色的即梦旧录音，030-2 末句回放 016.4 后半句。现场线索只在画面显示。角色名后的字母是音色试听顺序。','',
    '开场按职业选四条路线中的一条。制作时四条都录，选择按钮、场首旁白、结案单及普通居民走字幕。署名只在画面出现。先交纯人声。','',
    '首期收录主案和正常拜师。第二期收录四十八堂课及十界奇案精选。答错提示、认错人等未录片段放在补录部分。','',
    '| 角色 | 参考音色 | 首期 | 第二期 | 未录 | 表演方向 |','|---|---|---:|---:|---:|---|',
  ]
  for(const [role,[voice,style]] of Object.entries(cast)) {
    const byRole=l=>l.member===role
    md.push('| '+[name(role),voice,first.filter(byRole).length,second.filter(byRole).length,extra.filter(byRole).length,style].join(' | ')+' |')
  }
  md.push('','### 八位守将与教官借声','',
    '八位守将按画面身份另计。分配以逐句标注为准。标「教官借声」的句子沿用莱因哈特音色，以铠甲或传声管区分载体。','')
  for(const role of Object.keys(guards)) {
    const list=first.filter(l=>l.member===role)
    md.push('- **'+role+'**　'+list.length+' 句 · '+[...new Set(list.map(l=>l.voice))].join(' → ')+'。'+note[role])
  }
  const csv=[['定位','录制阶段','顺序','篇目','场景','说话人','配音角色','音色参考','表情','表演提示','录音正文','字数','读音提醒','字幕原文','后期及声线','对戏组首句','场次提示','试听参考','优先级','职业分支','游戏事件','分段备注','现场线索']]
  let part,phase,prev,block
  for (const [i,l] of lines.entries()) {
    const s=l.scene
    if(s.phase!==phase) {
      phase=s.phase
      md.push('','## '+titles[phase]+'　'+tally(phase===1?first:phase===3?second:extra),'')
    }
    if(s.part!==part) {
      part=s.part
      md.push('','### '+part,'')
    }
    if(s!==prev) {
      prev=s
      md.push('','#### '+s.title+(s.route?'　·　'+s.route:''),'')
      if(s.direction) md.push('> '+s.direction,'')
      if(s.sessionNote) md.push('> **分段**　'+s.sessionNote,'')
      if(sampleFiles[s.id])md.push('['+sampleFiles[s.id][0]+' 试听]('+sampleFiles[s.id][1]+')　仅供比对','')
    }
    if(block!==l.block) {
      block=l.block
      md.push('**对戏 '+block+'**','')
    }
    const role=name(l.speaker)
    const suffix=[l.pronunciation,l.fx,l.take!==l.words?'字幕保留本局署名':''].filter(Boolean).join(' · ')
    md.push('- `'+l.id+'` **'+role+'**（'+l.acting+'）　'+l.take+(suffix?'　*〔'+suffix+'〕*':''))
    if(l.evidence)md.push('','> 画面　'+l.evidence,'')
    csv.push([l.id,titles[s.phase],i+1,part,s.title,role,name(l.member),l.voice,l.tone,l.acting,l.take,l.size,l.pronunciation,l.words,l.fx,l.block,s.direction??'',l.sample??'',s.priority,s.route,s.event,s.sessionNote??'',l.evidence??''])
  }
  const split=md.findIndex(v=>v.startsWith('## 补录')||v.startsWith('## 第二期'))
  await mkdir('preview',{recursive:true})
  const write=(file,body)=>writeFile('preview/ember-dialogue'+file,body)
  const table=rows=>'\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
  await write('.md',md.join('\n')+'\n')
  await write('-first.md',md.slice(0,split).join('\n')+'\n')
  await write('.csv',table(csv))
  await write('-first.csv',table(csv.filter((row,i)=>!i||row[1]==='首期')))
  await write('-second.csv',table(csv.filter((row,i)=>!i||row[1]==='第二期')))
  for(const [label,batch] of [['主案与拜师',first.filter(l=>l.scene.priority==='主案与拜师')],['首期',first],['第二期',second],['补录',extra],['全量',lines]]) {
    console.log(label,tally(batch),batch===extra?'样片加权约 '+Math.round(chars(batch)*rate)+' 积分':'')
  }
  for(const r of [...Object.keys(cast),...Object.keys(guards)]){
    const a=first.filter(l=>l.member===r),b=extra.filter(l=>l.member===r)
    console.log(name(r),a.length,chars(a),b.length,chars(b))
  }
}

/** 有试听时直接内嵌，换机器审稿不用保留工作区的目录结构。 */
export async function samples() {
  const result={}
  for(const [key,[name,file,from,to]] of Object.entries(sampleFiles)){
    const bytes=await readFile('preview/'+file).catch(error=>{
      if(error.code!=='ENOENT')throw error
    })
    if(bytes)result[key]={name,from,to,audio:'data:audio/mpeg;base64,'+bytes.toString('base64')}
  }
  return result
}
