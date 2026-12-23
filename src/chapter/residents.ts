import { jobs, mentorKeys } from './content/jobs'
import { chats } from './content/dialogue'
import { siteKey, type Site } from './content/tower'
import { has, taken, type Run } from './model'
import { lessonAt, takeMaterial } from './content/lessons'
import { preferences } from './content/outings'

export const venues:Record<string,string> = {
  'f1.Q':'小青药摊','f1.A':'末日烧烤','bake.A':'阿禾面包房','bake.S':'阿禾面包房',
  'shop.A':'七号铁匠铺','shop.S':'七号铁匠铺','shop.K':'七号铁匠铺',
  'black.A':'八号旧铺','black.R':'八号旧铺',
}

export function residentPresent(g:Run,key:string) {
  if (key==='f1.s') return g.pets.includes('stone')
  if (key==='f3.J') return !g.pets.includes('stone')
  return true
}
export function residentId(key:string) {
  return key==='f1.s'?'f3.J':key
}
export function relation(g:Run,key:string) {
  if (mentorKeys.indexOf(key)===g.job && g.classDone || key==='hall.L' && g.victory) return '信任'
  return g.flags[key]?'认识':'初见'
}

/** 两只宠物到场即可结识。角色培养只记录本职线索和一次性的旧物。 */
export function investigate(g:Run, o:Site) {
  const k=siteKey(o)
  const first=!g.flags[k]
  g.flags[k]=true
  const pet=k==='f3.J'?'stone':k==='f6.O'?'lamp':null
  if (pet && !g.pets.includes(pet)) {
    g.pets.push(pet)
    return '结识'+(pet==='stone'?'小石甲':'豆灯')+' · 到月见旅馆换伴'
  }
  if (!first || g.job===null) return ''
  const item=lessonAt(g.job,k)
  if (item) return takeMaterial(g,item)
  return o.kind==='task'?'已调查 · '+o.title:''
}

/** 初见在调查前判定。重逢时先看城里的近况，服务规则留在各自面板。 */
export function dialogue(g:Run, key:string, first=false) {
  const king=g.victory
  if (key==='f1.s' && !residentPresent(g,key)) return '扫帚靠在墙边，柄上还挂着一串没破的小泡泡。'
  const greetings=chats[residentId(key)]?.paragraphs
  if (greetings) {
    if (king) {
      if (mentorKeys.includes(key)) return greetings[2]
      switch(key) {
        case 'hall.L': return '陛下，来签个名？逗你的。早上那行歪歪扭扭的字，贝蒂说谁也不许擦。'
        case 'hall.E': return '哟，陛下本人来了！你看，我把「讨伐魔王」那栏改成了「魔王本人到场」。'
        case 'f1.A': return '恭迎陛下！……行了，别笑了，我好不容易才忍住的。昨晚这桌，算公账还是私账？'
        case 'f1.a': return '橡皮还你！今天演魔王救人。我活到最后，连第三场的糖也领到了。'
        case 'f1.b': return '嘿，这次我写的戏。门往两边开，抬着担架也能过。'
        case 'bake.A': return '小焦边，瞧见我在你家窗户那儿招手了吗？你说要烤焦一点，我可记着呢。'
        case 'f3.O': return '陛下，今儿这张写的还是「查无此人」。您帮我瞧瞧，背面能不能批个假？'
      }
    }
    if (key==='hall.L' && g.job!==null) return has(g,'writ')
      ? '让我瞧瞧……信都叫你攥皱了。别一个人扛着，公会这边有我呢。'
      : '瞧瞧你签的名字，底下还冒出顶王冠来。眼熟吧？奥古斯拿它罩鸡翅呢。'
    if (key==='f1.A' && has(g,'writ')) return '手还疼不疼？刚才光顾着接鸡翅，都忘了问你。下回烫就撒手，摔不坏的。'
    if (key==='shop.A' && g.gear.includes('broken')) return '哎，慢点放……我见过它没断的样子。等你走到下一界，带界石回来，咱俩一起修。'
    if (key==='f2.N' && g.flags.power) return '嘿，老葛把信又念了一遍。我想学认字了。先学这两个，谢、谢。咦，原来只用学一个？'
    if (key==='f8.O' && taken(g,'f8.S')) return '您来啦。刚才有人在空柜子前看了半天，说这件展品真干净。'
    return greetings[first?0:1]
  }
  switch(key) {
    case 'hall.R': return '登记簿正面是讨伐队的花名册，倒过来翻，是魔王军的伙食账。中间两页，笔迹混在了一起。'
    case 'hall.S': return king?'展柜压着一张收条。验收人一栏是你的名字，日期却是十七年前。':'展签上写着「勇者亲笔」。凑近一看，只有八个字。「借用三天，保证归还。」'
    case 'f1.C': return king?'铜冠在手中轻轻震了三下。你把它重新扣回炉子上。':'铜冠的内侧还有那只小小的手印。'
    case 'f1.S': return king?'雕像背面，孩子们又加了一笔。新的一栏写着「一起救人」。':'勇者像背后刻着一排小字。勇者对魔王，十七比十七。'
    case 'f1.N': return king?'停战节加演 · 魔王救人。':g.flags.power?'第七号货梯恢复运行，蓝钥匙已到七号铺。':g.visited.includes('f5')?'七号铺有黄钥匙出售。':'向北出城。西边是旅馆，东边是商铺。'
    case 'inn.B': return '署名「绝不再回新手村」的客人，本月已经来过七次。'
    case 'inn.D': return '晒过的被子有太阳的味道。住宿请在梅露处办理。'
    case 'inn.C': return '全旅馆阳光最好的那一块，已经被一只猫霸占。'
    case 'bake.O': return '案台上的刻度量过布，也量过面。十二团一样大，第十三团上撒了一大把葱。'
    case 'home.H': return '椅背上挂着半件没缝完的旧披风。这里是你的书房。'
    case 'home.D': return '前代手记 ·「买张长一点的桌子。老有人临时来吃饭。」'
    case 'home.C': return '一只停走的表、一截活着的树枝，还有一张没印终点的车票。'
    case 'home.T': return '十二道杯印。你把桌脚下的加长板抽出来。板上第十三道印子里，嵌了一粒干透的葱花。'
    case 'home.W': return '披风下面压着一张末日烧烤的欠条。落款也是「陛下」。'
    case 'home.M': return '襄阳城边画着一只酒坛，下面有人替它画了一对翅膀。'
    case 'f3.T': return '碑面写着「身后即是故乡」，侧边有两道并排的剑痕。'
    case 'f3.d': return '清理两岗的骸骨士兵就会开门。'+(taken(g,'f3.p')?'西灯已灭。':'')+(taken(g,'f3.q')?'东灯已灭。':'')
    case 'f4.M': return '法阵断口处标着「等一息，轿厢里的人还没站稳」。你把这段空白也抄了下来。'
    case 'f5.H': return '床单上还有箭孔。「先看对面箭垛，再抬担架。」下面缝着两个人的名字，阿禾、莉薇娅。'
    case 'f6.c': return g.flags.power?'时刻表上，四楼到七楼的虚线已经描金。':'四楼到七楼之间的线被铅笔划断，旁边画了根电杆。'
    case 'f7.J': return has(g,'relic')?'你取出'+jobs[g.job!].relic+'。寄存条上写着「'+jobs[g.job!].mentor+'」，背面是今晚的游船时刻表。':'柜子里还留着另外三位旅客的东西。'
    case 'f7.I': return '蓝钥匙可开四层红匙库房，或八层断剑侧门。九层遗址的残影守着第二把。王座红门内另有一道回梯。'
    case 'f10.I': return '「有异议者，由本界守护者代为陈情。」库房钥匙登记在四层。'
    case 'f10.L': return king?'西街第三个窗户亮了。阿禾还在挥手。你也挥了半天，才想起望筒在自己这边。':'魔王城远远亮着一线灯火。西街第三个窗户还黑着。那是你家。'
    case 'f10.T': return king?'第七十二代魔王 · {姓名}':'前一页墨迹未干，下一行空着。'
    case 'f10.O': return king?'你敲两下，广场回一声。这回还听见了夹子碰在烤盘上的脆响。':'一枚小铜铃，和烧烤摊的王冠发出相同的音色。'
    default: return '这里还留着人们生活过的痕迹。'
  }
}
/** 初见前，地图的短标注、悬停、读屏和手动标记都只描述外貌。 */
function stranger(g:Run,k:string) {
  if (g.job===null && !g.flags[k]) return preferences[mentorKeys.indexOf(k)]?.tag
}
export function mapTitle(g:Run,s:Site) {
  return stranger(g,siteKey(s)) ?? s.title
}
export function shortName(g:Run,s:Site) {
  const k=siteKey(s)
  if (k==='f1.P' && g.victory) return '住所'
  if (k==='f3.d' && (taken(g,'f3.p') || taken(g,'f3.q'))) return '一灯'
  if ((k==='f4.E'||k==='f7.E') && g.flags.power) return k==='f4.E'?'直达7':'直达4'
  if (k==='f8.J' && !g.flags.latch) return '壁画'
  if (k==='f1.s' && !residentPresent(g,k)) return '扫帚'
  if (k==='f3.J' && !residentPresent(g,k)) return '空盔'
  if (k==='f1.H' && g.flags[k]) return '八号'
  if (k==='f3.R' && g.flags[k]) return '暗室'
  if (k==='f8.T' && g.flags[k]) return '暗室'
  if (s.kind==='switch' && g.flags[k]) return '已开'
  return stranger(g,k) ?? s.tag
}
