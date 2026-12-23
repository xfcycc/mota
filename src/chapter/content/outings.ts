import type { Job, Run } from '../model'
import { jobs, mentorKeys } from './jobs'
import { scenes, sites, type Site } from './tower'

export const preferences = [
  { wish:'我想一口气连出好几剑', look:'黑发、黑长衣，两把剑一黑一蓝，一手一把', tag:'黑衣客',
    betty:'他问我哪儿能试剑。我才说到「东边的七号铁匠铺」，他就跑了。你见到他，替我把后半句带到。别在店里试！',
    again:'这回认得我了吧？……双人组队的邀请，我还没撤。',
    offer:'把剑鞘放这儿吧。来，左右手各拿一把试试。沉的话，先换成木剑。' },
  { wish:'把天上的星星叫下来', look:'银色长发，宽檐黑帽上别着白花，带着扫帚', tag:'大帽子',
    betty:'早上她托我推荐一家清静的店写游记。我刚说到西边面包房的奶油卷，她就把本子合上了。',
    again:'您又回来了。看来在我的游记里，您还有下一段戏份呢。',
    offer:'羽毛笔借给您。先学会让它停下来，相信我，您会感谢我的。' },
  { wish:'救得了人，也打得了怪', look:'水蓝色长发，胸口有绿蝴蝶结，手里还拿着扇子', tag:'蓝发姑娘',
    betty:'广场北边有个荷花池。看见往天上飞的水了吗？我们可没在那里装喷头。',
    again:'回来啦！来，跟我念一遍，阿、库、娅。很好！后面再加上「女神大人」就完美啦！',
    offer:'哎，手指怎么划破了？杯子放下，手给我。……看，好啦！这招想不想学？' },
  { wish:'挡下这一击，再还一剑', look:'金发碧眼，蓝裙银甲，头顶翘着一绺头发', tag:'银甲骑士',
    betty:'她说要去巡视广场西边的烤摊。你出南门往左上看，哪儿烤肉最香，她就在哪儿。',
    again:'又见面了。我一直给你留着位子。请坐，趁热吃。',
    offer:'你把自己的午餐分给了身边的孩子？很好。来，我的分你一半。' },
]

// 沿用公会编号，地点只改变实际占格。每一站的台词和指路文字使用同一份资料。
function stop(j:Job,scene:string,x:number,y:number,where:string,line:string,entrance?:string) {
  const key=mentorKeys[j]
  const site:Site={...sites[key],residentKey:key,scene,pos:(y-1)*scenes[scene].width+x-1}
  return {site,where,line,entrance}
}

const forge=stop(0,'f1',17,11,'东街七号铁匠铺门外','别踩这条线。……啊，抱歉，我在量两把剑一起拔出来得占多宽的地方。')
const anvil=stop(0,'shop',5,4,'七号铁匠铺里，铁砧旁','我只说了句「能看看那把剑吗」，老巴就把一整排都搬下来了。救我一下。','f1.F')
const statue=stop(0,'f1',17,14,'广场勇者像东边','我跟小满说勇者也可以用两把剑。现在他在问，第二把剑的戏份算谁的。')
const bread=stop(1,'f1',9,12,'西街阿禾面包房门外','请不要往我的旅行包里看。那些面包是不同口味的，每一种都值得单独写一篇。')
const oven=stop(1,'bake',5,4,'阿禾面包房里，面包柜旁','我在等下一炉。上一炉？在我等这一炉的途中，它已经被吃掉了。','f1.B')
const windowSeat=stop(1,'inn',4,3,'月见旅馆里，窗台边','我花了半天写完一页游记。猫只花了一秒，就替我签好了名。','f1.I')
const lotus=stop(2,'f1',14,11,'广场北边的荷花池旁','往后退一点！再退一点！好了，这里是最佳观众席。哎呀，你怎么还是湿了？')
const pond=stop(2,'f1',7,20,'城西南的大池塘东岸','刚才有条鱼跟着我转了三圈！它一定是来听我布道的。……你把手里的面包收起来试试。')
const inn=stop(2,'inn',3,4,'月见旅馆里，登记簿旁','梅露说今晚包饭，只要我别碰厨房那桶汤。人家上次明明只是好心想洗个勺子嘛！','f1.I')
const roast=stop(3,'f1',10,15,'停战广场烤摊南边','你来了。要尝尝吗？这是我替大家挑选晚餐的第五次试吃。前四次也都很出色。')
const bakery=stop(3,'bake',5,3,'阿禾面包房里，烤炉对面','我答应替阿禾看着面包，绝不会少一块。……请不要问我已经看了多久。','f1.B')
const gate=stop(3,'f1',12,6,'北门内侧的紫藤树旁','从这里能看见每一个平安回来的人。我想在这里多站一会儿。')
const guild=(j:Job,line:string)=>({site:sites[mentorKeys[j]],where:'冒险者公会里',entrance:'f1.G',line})

// 进度只在城外推进。玩家刚问完路、正在走近或还在上课时，老师不会换地方。
const tours=[
  [forge,bread,lotus,roast],
  [anvil,oven,inn,gate],
  [statue,windowSeat,pond,bakery],
  [guild(0,'来还我上次借的磨刀石。怎么磨刀石也有逾期费啊？'),bread,lotus,roast],
  [anvil,oven,pond,guild(3,'我正在为贝蒂整理值勤表。稍等，午餐这一栏还可以再长一点。')],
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

export function residentSite(g:Run,key:string) {
  const j=mentorKeys.indexOf(key)
  return j<0 ? sites[key] : tour(g)[j].site
}
