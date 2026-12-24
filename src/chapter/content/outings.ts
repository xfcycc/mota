import type { Job, Run } from '../model'
import { jobs, mentorKeys } from './jobs'
import { scenes, sites, type Site } from './tower'

export const preferences = [
  { wish:'双刀，趁他没反应过来多砍几下', look:'穿黑衣，佩两把剑，一黑一蓝', tag:'黑衣客',
    betty:'人就在东街七号铁匠铺门外。你别趁人家试剑摸他口袋啊。',
    again:'又来啦？这回我两只手都空着。',
    offer:'剑鞘先寄你那儿。左手这把，拿稳。' },
  { wish:'魔法，最好能隔两条街动手', look:'银头发，戴大帽子，帽檐别了朵白花', tag:'大帽子',
    betty:'去西街阿禾面包房门口。拿着六个奶油卷的那位。',
    again:'录口供，还是来听课？两件事价钱可不一样。',
    offer:'您说得对。写完的笔录得让人签个字。' },
  { wish:'能治伤，顺手也能揍人', look:'蓝头发，绿蝴蝶结，手里有扇子', tag:'蓝发姑娘',
    betty:'在广场北边的荷花池。你躲远点，小穗才换的干衣裳。',
    again:'来来来，趁大家都在，再叫我一声！',
    offer:'我还会治淤青！你平常跟人打架多吗？' },
  { wish:'替人挡一剑，顺手反击', look:'金发，蓝裙，银甲，头顶翘着一绺头发', tag:'银甲骑士',
    betty:'就在停战广场烤摊南边。别等她吃完，我试过。',
    again:'想好了？请坐。我把盘子叠起来。',
    offer:'鸭子们请交给我。要试试这面盾吗？' },
]

// 沿用公会编号，地点只改变实际占格。每一站的台词和指路文字使用同一份资料。
function stop(j:Job,scene:string,x:number,y:number,where:string,line:string,entrance?:string) {
  const key=mentorKeys[j]
  const site:Site={...sites[key],residentKey:key,scene,pos:(y-1)*scenes[scene].width+x-1}
  return {site,where,line,entrance}
}

const forge=stop(0,'f1',85,23,'东街七号铁匠铺门外','我想打把短剑。老巴问我第三只手长哪儿了。')
const anvil=stop(0,'shop',5,4,'七号铁匠铺里，铁砧旁','白玉京的剑留在这儿过夜，得把门窗都关上。它认家。','f1.F')
const statue=stop(0,'f1',80,24,'广场勇者像东边','雕像少了半只手。你看，谁还给他糊了个纸剑格。')
const bread=stop(1,'f1',59,23,'西街阿禾面包房门外','看，收据。今天只买了一袋，您不用数了。')
const oven=stop(1,'bake',5,4,'阿禾面包房里，面包柜旁','您替我挡一下。阿禾太太坚持要把单价写在袋子上。','f1.B')
const windowSeat=stop(1,'inn',4,3,'月见旅馆里，窗台边','从这儿能看到警备局。您翻出去那扇窗，今天装了栏杆。','f1.I')
const lotus=stop(2,'f1',71,18,'广场北边的荷花池旁','天庭那边说人工降雨得提前报备。我就打了个喷嚏！')
const pond=stop(2,'f1',32,20,'城西南的大池塘东岸','这儿安静。你跟小穗想钓鱼的话，我就不告诉鱼啦。')
const inn=stop(2,'inn',3,4,'月见旅馆里，登记簿旁','梅露说神明也得登记。年龄那格才留了两位数！','f1.I')
const roast=stop(3,'f1',69,26,'停战广场烤摊南边','这一串请等它凉些。上次我也以为自己能忍住。')
const bakery=stop(3,'bake',5,3,'阿禾面包房里，烤炉对面','阿禾托我照看这炉面包。她还数过一遍。','f1.B')
const gate=stop(3,'f1',70,13,'北门内侧的紫藤树旁','小穗说你总爱抄近路。要我在这儿看着，你有没有走正门。')
const guild=(j:Job,line:string)=>({site:sites[mentorKeys[j]],where:'冒险者公会里',entrance:'f1.G',line})

// 进度只在城外推进。玩家刚问完路、正在走近或还在上课时，老师不会换地方。
export const tours=[
  [forge,bread,lotus,roast],
  [anvil,oven,inn,gate],
  [statue,windowSeat,pond,bakery],
  [guild(0,'那盏灯刚才亮了。我正替贝蒂换灯泡呢……'),bread,lotus,roast],
  [anvil,oven,pond,guild(3,'我和看板娘商量过了。晚归的人也得留一份热饭。')],
  [statue,windowSeat,lotus,roast],
]
export function tour(g:Run) {
  if (g.victory) return tours[5]
  if (g.visited.includes('f9')) return tours[4]
  if (g.flags.power) return tours[3]
  if (g.visited.includes('f4')) return tours[2]
  return tours[g.visited.includes('f2')?1:0]
}

export function whereabouts(g:Run,j:Job) {
  return jobs[j].mentor+'在'+tour(g)[j].where
}

/** 认错人和送错教材时，各位老师说法不同。录音稿和游戏共用这些分支。 */
export function directionsFrom(j:Job,clue:string) {
  return [
    '找人啊？'+clue+'。你这侦探还挺省脚力。',
    clue+'。您怎么把我也圈在嫌疑人里了？',
    clue+'。先写上我的名字！女神那两个字往大了写！',
    clue+'。便笺上的油印是我的，抱歉。',
  ][j]
}
export function returnToTeacher(j:Job,teacher:string) {
  return [
    '这得问'+teacher+'。练成了，回来让我也见识一下？',
    '您师父是'+teacher+'。我替您答了，课钱归谁呢？',
    '交给'+teacher+'啦！你包里那块点心倒是可以交给我。',
    '请交给'+teacher+'。手边这张值勤表借你看看。',
  ][j]
}

export function residentSite(g:Run,key:string) {
  const j=mentorKeys.indexOf(key)
  return j<0 ? sites[key] : tour(g)[j].site
}
