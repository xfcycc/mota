import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

// npm run dialogue 先从游戏生成全员对白，阅读版永远用字幕原文，含未入选配音的支线。
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const source = await readFile('preview/ember-dialogue.html','utf8')
const embedded = source.match(/^const \{[^\n]*\bscenes\b[^\n]*\}=(\{.*\})$/m)
if (!embedded) throw Error('缺少全章对白数据，请先运行 npm run dialogue')
const {heroineName,names,bookTitle,intros,scenes} = JSON.parse(embedded[1])
const server = await createServer({
  configFile:false, appType:'custom', logLevel:'error',
  server:{middlewareMode:true, ws:false, hmr:false, watch:null},
  optimizeDeps:{noDiscovery:true,include:[]},
})
const load = key=>server.ssrLoadModule('/src/chapter/'+key+'.ts')
const {places,storyEvents,eventDialogue} = await load('content/dialogue')
const {caseReport} = await load('quests')
const {jobs} = await load('content/jobs')
const {items} = await load('content/items')
const {sites,scenes:maps} = await load('content/tower')
const {dialogue} = await load('residents')
const {freshRun} = await load('model')
await server.close()

const chapters = []
const volume = (part,id,title,info='',image='')=>{
  const section = {part,id,title,info,image,entries:[]}
  chapters.push(section)
  return section
}
const events = new Map(storyEvents.flatMap(event=>eventDialogue(event).map(part=>[part.cue,event])))
const ordinaryPath = new Set(['hall.E','letter','crown','power','throne'])
const cuts = {'109':'入场','109-2':'碎甲','109-3':'封门','109-4':'致命一击'}
const order = new Intl.Collator('zh-CN',{numeric:true})
const plot = scenes.filter(s=>s.chapter).sort((a,b)=>order.compare(a.id,b.id))
const side = scenes.filter(s=>!s.chapter)
const seen = new Set()
let section
let floor
// 主线按段号连读，同一地点再访时不重复打印进场旁白。
for (const s of plot) {
  const intro = intros[s.chapter]
  const no = parseInt(s.id,10)
  const level = no>=118 ? 'extra' : no>=109 ? 'final' : intro.title.match(/^(\d+)F/)?.[1]??floor??'1'
  if (level!==floor || !section) {
    floor = level
    if (floor==='extra') {
      volume('正篇','dossier','结案回执','魔王城警备局　·　异常犯罪对策科').entries.push({
        title:'密件 001',text:caseReport,
      })
      section=volume('卷末','after','案后的几件小事','结案后回到城里、重访旧地才会遇见。')
    } else if (level==='final') {
      section=volume('正篇','final','十楼决战','以下按完整的战斗顺序收录登场、转阶段与落幕。','places/f10')
    } else {
      const key='f'+level
      section=volume('正篇',key,level+'F　'+maps[key].name,'',key==='f2'?'camp-hall':key==='f10'?'':'places/'+key)
    }
  }
  if (s.id==='102') section.info='红钥匙能打开王座厅。进入决战之前，还可以检查灯窗、授课名簿和铜铃。'
  const event=events.get(s.id)
  const essential=ordinaryPath.has(event)||/\.(before|after)$/.test(event)||(no>=110&&no<=117)
  const badge=cuts[s.id] ? '演出 · '+cuts[s.id] : no>=118 ? '彩蛋' : essential ? '主线' : '可选'
  const entry={...s,title:s.title.replace(/^[\d-]+　/,''),number:s.id,badge}
  if (!seen.has(s.chapter)) {
    entry.intro=intro
    seen.add(s.chapter)
  }
  section.entries.push(entry)
}

// 分支只出现一次，互斥选项和不同职业的对话相邻，便于比较。
const categories = {
  公会与拜师:'贝蒂的推荐、转念和四种拜师答复。每局只选一位老师。',
  导师相遇:'跟谁见面、想找谁，都会改变开场白。每组最后一段是追问。',
  师徒授课:'四种职业各有六堂基础课。按老师分组收录。',
  十界奇案:'六宗委托可独立调查。每案的三处证词可自由取证，推理后到现场验证。',
  师门散课:'每个职业六堂新课，拿到奇案教材后再找师父。教材与案件没有固定搭配。',
  城南发现:'这些小事由玩家主动触发，绕过它们也能走完整个案件。',
  同行私语:'只有'+heroineName+'和小穗听得见的话。',
  街坊闲聊:'在不同店铺和街角闲坐时听见的故事。',
  塔内闲聊:'旧楼层的熟人还有几句话想说。',
  问小穗:'同伴在赶路、读书和战败时的回应。',
  问候与回访:'初次见面、重逢与结案后的不同招呼。标有「候补」的招呼在已有剧情开场时会被替换。',
  指路与教学:'走错门、送错书或还缺一堂课时，老师们各自的回答。',
}
for (const group of new Set([...Object.keys(categories),...side.map(s=>s.group)])) {
  const list=side.filter(s=>s.group===group)
  if (!list.length) continue
  const extra=['问候与回访','指路与教学','问小穗'].includes(group)
  const page=volume(extra?'附录':'番外','side-'+chapters.length,group,categories[group])
  for (const s of list) {
    const match=s.id.match(/^(?:mentor|meet|elective)(\d+)\.(.+)$/)
    let badge=s.id.startsWith('file')?'奇案 0'+s.id.slice(4,5):'可选'
    if (match) {
      const [,j,branch]=match
      badge=jobs[j].mentor
      if (s.id.startsWith('meet')) badge+=' · '+(branch==='pitch'?'追问':'想找'+jobs[branch].mentor)
    }
    const substitute=/^hello\.(hall\.[EL]|f1\.[abA]|bake\.A|f2\.N|f3\.O|f[689]\.O)\.0$/.test(s.id)
    page.entries.push({...s,badge:substitute?'候补':extra?'':badge})
  }
}

// 对话表外的条件招呼只在相应地点、进度和物品状态下出现。
const g=freshRun()
const followups=volume('附录','visits','再去看一眼','路上发生了些事，再去找老熟人，听到的话就会变。')
const changes=[
  ['hall.L','收到委托',{job:0,bag:{letter:1}}],
  ['hall.L','拿到封存令',{job:0,bag:{writ:1}}],
  ['f1.A','拿到封存令',{bag:{writ:1}}],
  ['shop.A','带回断剑',{gear:['broken']}],
  ['f2.N','货梯通电',{flags:{power:true}}],
  ['f8.O','取走断剑',{removed:{[sites['f8.S'].id]:true}}],
  ['f1.l','补灯铺',{storyLog:['knot.shadow']}],
  ['f1.t','糖画摊',{storyLog:['knot.sugar']}],
  ['f1.d','渡口',{storyLog:['knot.ferry']}],
]
for (const [key,title,state] of changes) {
  const speaker=sites[key].title, words=dialogue({...g,...state},key)
  if (!side.some(s=>s.lines.some(l=>l.speaker===speaker && l.words===words))) {
    followups.entries.push({title,lines:[{speaker,words}]})
  }
}
const crowd=await readFile('src/chapter/StreetCrowd.vue','utf8')
const calls=Array.from(crowd.matchAll(/guest\('[^']+',\d+,\d+,\d+,'([^']+)'/g),m=>m[1])
followups.entries.push({title:'十字街头',badge:'行人气泡',text:calls.map(t=>'「'+t+'」')})
const atlas=volume('附录','places','风物志',heroineName+'与小穗在路上记下的见闻。')
for (const {title,paragraphs} of Object.values(places)) atlas.entries.push({title,text:paragraphs})
const records=volume('附录','notes','物证与现场','按地点收录调查文字，同一件物品在不同进度下会有新的发现。')
for (const key of ['letter','writ','pass']) records.entries.push({title:items[key].name,text:[items[key].note]})
// 临时对白在地图交互处直接显示，不经过居民的常驻问候。
const session=await readFile('src/chapter/session.ts','utf8')
for (const [,title,body] of session.matchAll(/\btalk\('([^']+)','([^']+)'/g)) {
  records.entries.push({title,text:[body]})
}
const services=await readFile('src/chapter/Services.vue','utf8')
const forge=services.match(/const forge=\{speaker:'([^']+)',words:'([^']+)'/)
if (forge) records.entries.push({title:'铁砧',lines:[{speaker:forge[1],words:forge[2]}]})
records.entries.push({title:'七号铺旁的扫帚',text:[dialogue(g,'f1.s')]})
const revisit=[
  ['初见',{...g,first:true}],['再访',g],['抵达二楼',{...g,visited:['f2']}],
  ['抵达五楼',{...g,visited:['f5']}],['通电后',{...g,flags:{power:true}}],
  ['西灯熄灭',{...g,removed:{[sites['f3.p'].id]:true}}],
  ['东灯熄灭',{...g,removed:{[sites['f3.q'].id]:true}}],
  ...jobs.map((job,j)=>[job.title,{...g,job:j,bag:{relic:1}}]),
  ['井边的发现',{...g,storyLog:['knot.well']}],['结案后',{...g,victory:true}],
]
for (const [key,site] of Object.entries(sites)) {
  if (!['lore','story','task'].includes(site.kind)&&!['f3.d','f4.w'].includes(key)) continue
  const variants=new Map()
  for (const [when,state] of revisit) {
    const words=dialogue(state,key,state.first)
    if (!variants.has(words)) variants.set(words,when)
  }
  const text=[...variants].map(([words,when])=>(variants.size>1?'〔'+(when==='初见'?'平时':when)+'〕':'')+words)
  records.entries.push({title:maps[site.scene].name+' · '+site.title,text})
}

const webp=src=>readFile('src/chapter/art/'+src+'.webp','base64')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fill=s=>s.replaceAll('{姓名}',heroineName)
const md=['# '+bookTitle,'','魔王城异常事件簿　·　第一卷　｜　全本剧本','',
  '正篇依段号连读。可选片段与彩蛋保留在对应场景中，互斥的拜师路线、居民闲聊和调查记录另卷收录。','']
const markup=[],links=[]
let part
for (const c of chapters) {
  if (c.part!==part) {
    part=c.part
    links.push('<b>'+part+'</b>')
  }
  links.push('<a href="#'+c.id+'">'+esc(c.title)+'</a>')
  const background=c.image?'<img alt="" loading="lazy" src="data:image/webp;base64,'+await webp(c.image)+'">':''
  markup.push('<section id="'+c.id+'"><header'+(background?' class="land"':'')+'>'+background+'<div><small>'+part+'</small><h2>'+esc(c.title)+'</h2></div></header>')
  md.push('## '+part+'　·　'+c.title,'')
  if (c.info) {
    markup.push('<p class="summary">'+esc(c.info)+'</p>')
    md.push(c.info,'')
  }
  for (const [index,s] of c.entries.entries()) {
    const optional = s.number && s.badge==='可选'
    markup.push('<article id="scene-'+(s.id??c.id+'-'+index)+'"'+(optional?' class="optional"':'')+'>')
    if (s.intro) {
      markup.push('<aside><b>'+esc(s.intro.title)+'</b>')
      md.push('**'+s.intro.title+'**','')
      for (const p of s.intro.paragraphs) {
        markup.push('<p>'+esc(fill(p))+'</p>')
        md.push(fill(p),'')
      }
      markup.push('</aside>')
    }
    markup.push('<h3>'+(s.number?'<i>'+s.number+'</i>':'')+esc(s.title)+(s.badge?'<small>'+esc(s.badge)+'</small>':'')+'</h3>')
    md.push('### '+(s.number?s.number+'　':'')+s.title+(s.badge?'　〔'+s.badge+'〕':''),'')
    if (s.direction) {
      markup.push('<blockquote><b>演出</b>'+esc(s.direction)+'</blockquote>')
      md.push('> **演出**　'+s.direction,'')
    }
    for (const p of s.text??[]) {
      markup.push('<p>'+esc(fill(p))+'</p>')
      md.push(fill(p),'')
    }
    for (const line of s.lines??[]) {
      const who=names[line.speaker]??line.speaker, words=fill(line.words)
      const style=line.speaker==='你'?'self':line.speaker==='小穗'?'girl':''
      const tone=line.tone&&line.tone!=='自然'?line.tone:''
      markup.push('<p class="line '+style+'"><b>'+esc(who)+(tone?'<em>'+esc(tone)+'</em>':'')+'</b><span>'+esc(words)+'</span></p>')
      md.push('**'+who+'**'+(tone?'（'+tone+'）':'')+'　'+words,'')
      if (line.evidence) {
        markup.push('<p class="line"><b>现场线索</b><span>'+esc(line.evidence)+'</span></p>')
        md.push('> '+line.evidence,'')
      }
    }
    markup.push('</article>')
  }
  markup.push('</section>')
}
const values={
  TITLE:esc(bookTitle),HEROINE:esc(heroineName),COVER:await webp('first-trip'),INDEX:links.join('\n'),PAGES:markup.join('\n'),
  COUNT:plot.length,LINES:chapters.flatMap(c=>c.entries).reduce((n,s)=>n+(s.lines?.length??0),0).toLocaleString('zh-CN'),
}
const template=await readFile('scripts/casebook.html','utf8')
await writeFile('preview/ember-casebook.html',template.replace(/__([A-Z]+)__/g,(_,k)=>values[k]))
await writeFile('preview/ember-casebook.md',md.join('\n'))
console.log('全本剧本',bookTitle,'·',plot.length,'段正篇及彩蛋，',side.length,'段分支与日常，',values.LINES,'句对白，',atlas.entries.length,'处风物。')
