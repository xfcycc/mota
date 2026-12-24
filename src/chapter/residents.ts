import { jobs, mentorKeys } from './content/jobs'
import { chats } from './content/dialogue'
import { siteKey, type Site } from './content/tower'
import { awaitingLetter, has, taken, type Run } from './model'
import { lessonAt, takeMaterial } from './content/lessons'
import { items } from './content/items'
import { colorOf, isBottle } from './world'
import { preferences } from './content/outings'

export const venues:Record<string,string> = {
  'f1.Q':'小青药摊','f1.A':'末日烧烤','bake.A':'阿禾面包房','bake.S':'阿禾面包房',
  'shop.A':'七号铁匠铺','shop.S':'七号铁匠铺','shop.K':'七号铁匠铺',
  'black.A':'八号旧铺','black.R':'八号旧铺',
}

export function residentPresent(g:Run,key:string) {
  if (key==='f1.s') return !!g.flags['f3.J']
  if (key==='f3.J') return !g.flags['f3.J']
  return true
}
export function residentId(key:string) {
  return key==='f1.s'?'f3.J':key
}
export function relation(g:Run,key:string) {
  if (mentorKeys.indexOf(key)===g.job && g.classDone || key==='hall.L' && g.victory) return '信任'
  return g.flags[key]?'认识':'初见'
}

/** 记录调查与初见，首次找到本职教材时交给玩家。 */
export function investigate(g:Run, o:Site) {
  const k=siteKey(o)
  const first=!g.flags[k]
  g.flags[k]=true
  if (!first || g.job===null) return ''
  const item=lessonAt(g.job,k)
  if (item) return takeMaterial(g,item)
  return o.kind==='task'?'已调查 · '+o.title:''
}

/** 初见在调查前判定。重逢时先看城里的近况，服务规则留在各自面板。 */
export function dialogue(g:Run, key:string, first=false) {
  const closed=g.victory
  if (key==='f1.s' && !residentPresent(g,key)) return '扫帚边还挂着两颗小泡泡。'
  const greetings=chats[residentId(key)]?.paragraphs
  if (greetings) {
    if (closed) {
      if (mentorKeys.includes(key)) return greetings[2]
      switch(key) {
        case 'hall.L': return '沈鸢说要给你留扇窗。我以为她开玩笑呢。你还真从那儿进来啊？'
        case 'hall.E': return '有人来找你们。放心，我照小穗教的，先收定金，再给地址。'
        case 'f1.A': return '都说昨晚军械库坏了。你俩倒好，趁黑把我这盘烤串端走了吧？'
        case 'f1.a': return '你评评理！演勇者怎么还得自己带把剑啊？'
        case 'f1.b': return '小穗说演侦探得先学会翻窗。你能替我跟我爸说说吗？'
        case 'bake.A': return '小穗来买了两个，说你还没吃。你来买两个，又说她还没吃。你俩商量好了吧？'
        case 'f3.O': return '嘿，今儿那台点名钟，头一回让我自己签了个退。'
      }
    }
    if (key==='hall.L' && g.job!==null && !awaitingLetter(g)) return has(g,'writ')
      ? '你问我能不能替你作证？先说清楚，你想让我记得，还是忘掉？'
      : '沈鸢在广场烤摊旁。去吧，别把她那卷封条也顺回来。'
    if (key==='f1.A' && has(g,'writ')) return '炉子我没动。你们再不来，我就只能卖凉拌菜了。'
    if (key==='shop.A' && g.gear.includes('broken')) return '轻点放。我见过它没断的样子。下个世界捎块界石回来，咱俩修。'
    if (key==='f2.N' && g.flags.power) return '货梯又响了！下回你要运什么，捎上我。我得听听它现在还夹不夹骨头。'
    if (key==='f8.O' && taken(g,'f8.S')) return '有人盯着空柜子看了半天，夸我擦得干净。'
    if (key==='f1.l' && g.storyLog.includes('knot.shadow')) return '灯上多画了个扎俩小髻的。看，她在你身后，也学会半招了。'
    if (key==='f1.t' && g.storyLog.includes('knot.sugar')) return '换了根针，第一回就转到龙了！小穗，快拿稳，尾巴烫。'
    if (key==='f1.d' && g.storyLog.includes('knot.ferry')) return '你们俩又踩着点来。行，慢慢系鞋带。我等着。'
    return greetings[first?0:1]
  }
  switch(key) {
    case 'hall.R': return '公会的补考名册。一行名字让墨水糊住了。小穗默默把墨水瓶收进包里。'
    case 'hall.S': return closed?'你盯着剑格看了很久。小穗把你的手从玻璃上拉下来，牵住了。':'展柜下沿一排小小的鼻印。最左边那个，在小穗的袖子底下消失了。'
    case 'f1.C': return closed?'铜冠已经洗过。新贴的纸条上写着「物证借用请打欠条」。':'铜皮擦得发亮。你背后的巷口，一只猫正把爪子伸向烤架。'
    case 'f1.S': return closed?'孩子们把一串纸糊的山楂挂在了勇者的剑尖上。没人来摘。':'小穗踮起脚尖，想看清勇者的佩剑。她说，戏台上的那把有这么长？'
    case 'f1.j': return '摊上摊着一幅星图。河上三座桥，恰好落在三颗亮星的倒影里。'
    case 'f1.v': return '茶杯下压着一封没有收件人的信，信封上画着对岸的风车。'
    case 'f1.q': return '药香里掺了一点甜味。窗台上的小碟里还有几滴蜂蜜。'
    case 'f1.k': return '草人胸口别着一朵纸花。今天比的是谁能射下花瓣，又不伤到花心。'
    case 'f1.c': return '长针短针叠在一起。对岸剧场的鼓手已经举起了鼓槌。'
    case 'f1.h': return '两副新甲被擦得锃亮。你在胸甲上看见了倒过来的钟楼。'
    case 'f1.u': return '一批彩纸和灯芯刚刚靠岸。送货单上写着南岸剧场。'
    case 'f1.r': return '窗框上晾着几片苹果干，空气里都是甜味。'
    case 'f1.z': return '幕布后传来一声轻咳。台词本第一页只写了三个字，别回头。'
    case 'f1.f': return '摊主把笑脸和哭脸系在同一根带子上。翻个面，悲剧就成了喜剧。'
    case 'f1.n': return '小钟的绳结上系着一只纸鸟，翅膀朝着古树。'
    case 'f1.y': return '你把手贴在树门上。门里传来三声钟响，和河对岸分毫不差。'
    case 'garden.T': return '玻璃上沾着细小的水珠，每一颗都照出一座倒立的花园。'
    case 'stars.T': return '镜筒对准了南岸。风车的叶片慢慢掠过镜头。'
    case 'lion.T': return '值班表末尾用三种笔迹写着同一句话。「教孩子比剑，先把真家伙收好。」'
    case 'jewel.T': return '每一颗宝石下，都垫着一小块不同颜色的绒布。'
    case 'circus.T': return '箱底藏着一根亮晶晶的羽毛。'
    case 'mill.T': return '石缝里还卡着一粒金黄的麦子。'
    case 'f1.N': return closed?'警备局通报　旧军械库线路老化，已修复。下面贴着一张寻猫启事，比通报大了整整一圈。':g.flags.power?'货梯通了，七号铺有蓝钥匙了。':g.visited.includes('f5')?'七号铺新到黄钥匙。':'北门出城，往西住店，往东买东西。绕过公会，南街有灯市。'
    case 'f1.e': return first?'你把青色的纸灯推到河里。它打了个转，铁皮拿篙尖轻轻一拨，它就赶上了大伙儿。'
      : closed?'你把纸灯转了个面。小穗在背面写着「下次老大说不许跟，记得穿跑得快的鞋」。':'一河的灯，只有你放的那盏系着青绳。'
    case 'f1.w': return g.storyLog.includes('knot.well')?'水面上只剩一个太阳了。小穗在井沿系了个小小的红结。'
      : g.visited.includes('f2')?'井底闪着两圈金光。小穗踮起脚，又数了一遍。':'井绳磨得发白。井沿刻着好几排名字，后头都打了个勾。'
    case 'inn.B': return '「再也不回新手村」。这个月第七次签这个名了。'
    case 'inn.D': return '被子刚晒过。想留宿就找梅露。'
    case 'inn.C': return '窗台上那块太阳，猫先占了。'
    case 'bake.O': return '十二团面一样大。多出来的那团裹满了葱。'
    case 'home.H': return '你的椅子旁边多了一张小凳子。坐垫底下压着把备用钥匙，够不着锁的小姑娘配的。'
    case 'home.D': return '手记第一页，笔迹一高一低。「证人有权保持沉默。」「老大，证人是只猫。」'
    case 'home.C': return '物证柜上贴了小穗的字。「请勿食用」。底下补了一行，「老大也不行。」'
    case 'home.T': return '桌面摊着小穗画的现场图。她给自己画了张哭脸，手还攥着你的袖子。'
    case 'home.W': return '披风的破口缝好了。摸摸口袋，多了两颗硬糖，还有一张收据。'
    case 'home.M': return '襄阳城边上画着一只酒坛。有人在坛口添了行字，「查案顺路的话，替我闻一下。」'
    case 'f3.T': return '「身后即是故乡」。侧面两道剑痕，朝着相反的方向。'
    case 'f3.d': return '两岗骸兵各守一灯。灯全灭，军需库就开了。'+(taken(g,'f3.p')?'西灯已灭。':'')+(taken(g,'f3.q')?'东灯已灭。':'')
    case 'f4.M': return '法阵的缺口太整齐了。小穗举起描纸，隔着纸也能看见底下的刀痕。'
    case 'f4.w': return '砖缝里卡着几屑纸。小穗递来镊子，另一只手已经摊开了物证袋。'
    case 'f5.H': return '床单上有箭孔。翻到背面，阿禾和莉薇娅的名字缝在一起。'
    case 'f6.c': return g.flags.power?'四楼直达七楼。时刻表重新亮起，底下那行「民用教习」却暗了。':'四楼到七楼那条线断了。旁边画着一根电杆。'
    case 'f7.J': return has(g,'relic')?'你取出'+jobs[g.job!].relic+'。寄存条上是'+jobs[g.job!].mentor+'的名字。':'还剩三格，留给另外三位旅客。'
    case 'f7.I': return '蓝钥匙能开四楼库房或八楼侧门。九楼西边的残影还守着一把。'
    case 'f10.I': return closed?'警备局贴了张封条。小穗把卷起来的角按了回去。':'红门钥匙由四楼王库保管。老规矩，借用请签名。'
    case 'f10.L': return closed?'戏台的幕布又拉开了。散场的人往回跑，生怕错过加演。':'从这里看下去，连广场上谁掀了烤摊的盖子，都一清二楚。'
    case 'f10.T': return closed?'小穗借了你的笔，在最后一行填好下课时间。她等那滴墨干了才合上本子。':'授课人一栏，最后那一笔总往左勾。「下课时间」底下连个墨点都没有。'
    case 'f10.O': return closed?'晃了一下，铃舌碰在铜壁上。余音散了，没人应。':'铃柄缠了布，磨得发亮。小穗拽了拽你，别急着试。'
    default: return '有人在灰上画了个笑脸。'
  }
}
/** 初见前，地图的短标注、悬停、读屏和手动标记都只描述外貌。 */
function stranger(g:Run,k:string) {
  if (g.job===null && !g.flags[k]) return preferences[mentorKeys.indexOf(k)]?.tag
}
export function mapTitle(g:Run,s:Site) {
  // 悬停、地图标记和读屏共用外观名，开箱前不透露奖励。
  if (s.kind==='chest') return '宝箱'
  if (isBottle(s)) return '血瓶'
  if (s.kind==='key') return items[colorOf(s)].name
  if (s.kind==='skill') return s.tag
  return stranger(g,siteKey(s)) ?? s.title
}
export function shortName(g:Run,s:Site) {
  const k=siteKey(s)
  if (k==='f1.P' && g.victory) return '取证室'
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
