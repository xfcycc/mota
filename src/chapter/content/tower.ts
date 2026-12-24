import { chiefSites, chiefTitles, ranks, units, type Family, type Role } from './deployment'
import { bottlePlacements } from './bottles'
import { jobs } from './jobs'
import { cityLanding, cityLines } from './city'

/** 第一章手工地图。基础物件与守军使用同一套坐标。 */
export type Kind = 'stairs' | 'yellow' | 'gem' | 'building' | 'npc' | 'story' | 'secret' | 'lore' | 'task' | 'service' | 'equip' | 'mob' | 'key' | 'gold' | 'chest' | 'heal' | 'skill' | 'hard' | 'elite' | 'gate' | 'blue' | 'switch' | 'red' | 'boss'
type XY = [number, number]
type Definition = [uid: string, kind: Kind, tag: string, name: string, target?: string, landing?: XY]
interface Layout {
  id: string
  floor: number
  name: string
  motto: string
  lines: string[]
  points: Record<string, Definition>
  dangers?: Record<string, { title: string; tiles: XY[]; aura?: boolean; damage?: number; rate?: number }>
}

const layouts: Record<string, Layout> = {
  f1: {
    id: 'F01', floor: 1, name: '魔王城', motto: '停战节的糖葫芦摊',
    lines:cityLines,
    points: {
      U: ['north','stairs','2F','北门','f2.D',[6,12]],
      Y: ['depotDoor','yellow','黄门','旧库黄门'],
      R: ['ruby','gem','赤晶','赤晶石'],
      P: ['home','building','旧宫','王宫旧区','home.X',[5,8]],
      G: ['guild','building','公会','冒险者公会','hall.X',[5,8]],
      A: ['grill','npc','烧烤','奥古斯'],
      C: ['crown','story','铜冠','倒扣的铜冠'],
      I: ['inn','building','旅馆','月见旅馆','inn.X',[4,6]],
      B: ['bakery','building','面包','阿禾面包房','bake.X',[4,6]],
      F: ['forge','building','七号','七号铁匠铺','shop.X',[4,6]],
      H: ['gap','secret','砖缝','断号的墙砖','black.X',[3,4]],
      Q: ['apothecary','npc','药摊','小青'],
      M: ['growth','npc','摩尔','白胡子摩尔'],
      S: ['statue','lore','勇者','勇者像'],
      a: ['boy','npc','小满','小满'],
      b: ['friend','npc','加尔','加尔'],
      s: ['slime','npc','咕叽','咕叽'],
      N: ['board','lore','告示','停战节告示'],
      m: ['granny','npc','玛莎','玛莎'],
      o: ['elder','npc','老莫','老莫'],
      t: ['sugar','npc','糖画','糖画师小芽'],
      l: ['lamps','npc','灯铺','补灯匠阿栎'],
      d: ['ferryman','npc','渡口','摆渡人铁皮'],
      e: ['lantern','lore','放灯','河灯台'],
      w: ['well','lore','旧井','公会东边的旧井'],
      V: ['garden','building','温室','琉璃温室','garden.X',[4,6]],
      T: ['stars','building','观星塔','观星塔','stars.X',[4,6]],
      K: ['lion','building','骑士营','金狮骑士营','lion.X',[4,6]],
      J: ['jewel','building','宝石','宝石工坊','jewel.X',[4,6]],
      Z: ['circus','building','戏团','星幕戏团','circus.X',[4,6]],
      W: ['mill','building','磨坊','麦风磨坊','mill.X',[4,6]],
      j: ['books','lore','书屋','紫藤书屋'],v: ['rose','lore','花亭','蔷薇亭'],
      q: ['herbs','lore','药坊','青瓶药坊'],k: ['range','lore','靶场','演武场'],
      c: ['clock','lore','钟楼','东街钟楼'],h: ['armor','lore','铸甲','铸甲铺'],
      u: ['warehouse','lore','货栈','东港货栈'],r: ['apple','lore','小屋','苹果小屋'],
      z: ['theatre','lore','剧场','太阳剧场'],f: ['mask','lore','面具','面具摊'],
      n: ['chapel','lore','礼拜堂','林间礼拜堂'],y: ['tree','lore','古树','蓝叶古树'],
      i: ['gardener','npc','阿萝','花匠阿萝'],g: ['keeper','npc','园丁','老园丁'],
      p: ['knight','npc','见习','见习骑士'],x: ['loader','npc','搬运','卸货工'],
      D: ['drummer','npc','鼓手','小鼓手'],E: ['carrier','npc','送面','送面人'],
      L: ['ranger','npc','守林','守林人'],
    },
  },
  garden: {
    id:'F01.garden',floor:1,name:'琉璃温室',motto:'等花开的人',
    lines:['#######','##.T.##','#.....#','#..A..#','##...##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','蔷薇花园','f1.V',cityLanding('V')],
      A:['student','npc','学徒','草木学徒'],T:['flowers','lore','花架','玻璃花房'],
    },
  },
  stars: {
    id:'F01.stars',floor:1,name:'观星塔',motto:'两条银河',
    lines:['#######','##.T.##','#.....#','#...A.#','##...##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','蔷薇花园','f1.T',cityLanding('T')],
      A:['stargazer','npc','观星','观星人'],T:['telescope','lore','望远镜','黄铜望远镜'],
    },
  },
  lion: {
    id:'F01.lion',floor:1,name:'金狮骑士营',motto:'放假的骑士',
    lines:['#######','#######','#.....#','#..A..#','##..T##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','钟楼街','f1.K',cityLanding('K')],
      A:['officer','npc','值日','值日官'],T:['log','lore','营务簿','营务簿'],
    },
  },
  jewel: {
    id:'F01.jewel',floor:1,name:'宝石工坊',motto:'石头里的蓝树',
    lines:['#######','###T###','#.....#','#...A.#','##...##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','钟楼街','f1.J',cityLanding('J')],
      A:['lapidary','npc','切石','切石师'],T:['gems','lore','宝石','晶石柜'],
    },
  },
  circus: {
    id:'F01.circus',floor:1,name:'星幕戏团',motto:'谢幕时的星星',
    lines:['#######','#######','#.....#','#.T.A.#','##...##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','南街灯市','f1.Z',cityLanding('Z')],
      A:['host','npc','报幕','报幕人'],T:['props','lore','道具','道具箱'],
    },
  },
  mill: {
    id:'F01.mill',floor:1,name:'麦风磨坊',motto:'第一袋细面',
    lines:['#######','##T####','#.....#','#..A..#','##...##','##...##','###X###'],
    points:{
      X:['out','stairs','出口','麦风田野','f1.W',cityLanding('W')],
      A:['miller','npc','磨坊','磨坊主'],T:['stone','lore','磨盘','石磨'],
    },
  },
  hall: {
    id: 'F01.guild', floor: 1, name: '冒险者公会', motto: '侦探来补第一堂课',
    lines: [
      '#########',
      '####L####',
      '#R.....S#',
      '##A...B##',
      '##.....##',
      '##C...D##',
      '##.....##',
      '##.E...##',
      '####X####',
    ],
    points: {
      X: ['out','stairs','出口','停战广场','f1.G',cityLanding('G')],
      A: ['blade','npc',jobs[0].mentor,jobs[0].mentor+' · 剑客导师'],
      B: ['arcane','npc',jobs[1].mentor,jobs[1].mentor+' · 魔法师导师'],
      C: ['light','npc',jobs[2].mentor,jobs[2].mentor+' · 牧师导师'],
      D: ['shield','npc',jobs[3].mentor,jobs[3].mentor+' · 骑士导师'],
      L: ['chief','npc','会长','莉薇娅'],
      E: ['clerk','npc','贝蒂','贝蒂'],
      S: ['case','lore','展剑','勇者佩剑'],
      R: ['register','lore','登记','旧登记簿'],
    },
  },
  inn: {
    id: 'F01.inn', floor: 1, name: '月见旅馆', motto: '猫先占了床',
    lines: [
      '#######',
      '#D.##C#',
      '#.....#',
      '##...##',
      '#B....#',
      '##I..##',
      '###X###',
    ],
    points: {
      X: ['out','stairs','出口','麦灯巷','f1.I',cityLanding('I')],
      I: ['hostess','npc','梅露','梅露'],
      B: ['book','lore','住客','登记簿'],
      D: ['bed','lore','客床','靠窗的床'],
      C: ['cat','lore','窗台','窗台'],
    },
  },
  bake: {
    id: 'F01.bakery', floor: 1, name: '阿禾面包房', motto: '多加一份葱',
    lines: [
      '#######',
      '#O##..#',
      '#.....#',
      '#.....#',
      '##SA..#',
      '#....##',
      '###X###',
    ],
    points: {
      X: ['out','stairs','出口','麦灯巷','f1.B',cityLanding('B')],
      A: ['baker','npc','阿禾','阿禾'],
      O: ['oven','lore','烤炉','烤炉'],
      S: ['food','service','面包','面包柜'],
    },
  },
  shop: {
    id: 'F01.forge', floor: 1, name: '七号铁匠铺', motto: '第一车到货',
    lines: [
      '#######',
      '#S..###',
      '##.T.##',
      '#C....#',
      '#....K#',
      '##..A##',
      '###X###',
    ],
    points: {
      X: ['out','stairs','出口','旧商业街','f1.F',cityLanding('F')],
      A: ['smith','npc','老巴','铁锤老巴'],
      K: ['keys','service','钥匙','军需钥匙架'],
      T: ['anvil','service','升阶','铁砧'],
      C: ['apprentice','npc','阿铜','阿铜'],
      S: ['rack','service','武器','精锻武器架'],
    },
  },
  black: {
    id: 'F01.hidden', floor: 1, name: '八号旧铺', motto: '找回缺失的门牌',
    lines: [
      '#####',
      '#R#.#',
      '#.A.#',
      '#...#',
      '##X##',
    ],
    points: {
      X: ['out','stairs','出口','断号墙砖','f1.H',cityLanding('H')],
      A: ['dealer','npc','军需','三只手先生'],
      R: ['safe','service','红匙','备用红钥匙匣'],
    },
  },
  home: {
    id: 'F01.home', floor: 1, name: '王宫旧区', motto: '事务所旧址 · 取证工作室',
    lines: [
      '#########',
      '####H####',
      '#......M#',
      '##D...C##',
      '#.......#',
      '#..#T#..#',
      '#W.....##',
      '##.....##',
      '####X####',
    ],
    points: {
      X: ['out','stairs','出口','王宫前庭','f1.P',cityLanding('P')],
      H: ['seat','lore','旧椅','书房椅子'],
      D: ['diary','lore','手记','侦探手记'],
      C: ['cabinet','lore','物证','物证柜'],
      T: ['table','lore','长桌','取证长桌'],
      W: ['cloak','lore','衣架','旧披风'],
      M: ['map','lore','地图','墙上地图'],
    },
  },
  f2: {
    id: 'F02', floor: 2, name: '废弃军营', motto: '第一把黄钥匙',
    lines: [
      '#############',
      '#V..#C..#.U.#',
      '#...#...#...#',
      '##s###b###.##',
      '#..L#......P#',
      '#...###.##..#',
      '##.####m#####',
      '#........#.N#',
      '#...K.......#',
      '#####a###.###',
      '#...#...#...#',
      '#.H...D.#...#',
      '#############',
    ],
    points: {
      D: ['down','stairs','1F','回北门','f1.U',cityLanding('U')],
      H: ['cap','equip','军帽','旧军帽'],
      a: ['slimeA','mob','苔泥','苔泥怪·南营'],
      K: ['firstKey','key','黄匙','黄钥匙一'],
      N: ['porter','npc','七号','骨头七号'],
      L: ['campPurse','gold','钱袋','西营的钱袋'],
      s: ['soldier','mob','骸兵','骸骨士兵'],
      V: ['sapphire','gem','蓝晶','蓝晶石'],
      m: ['slimeB','mob','苔泥','苔泥怪·北闸'],
      b: ['bat','mob','蝙蝠','灰翼蝙蝠'],
      C: ['boots','chest','宝箱','牛皮短靴'],
      P: ['bottle','heal','血瓶','固定大血瓶'],
      U: ['up','stairs','3F','去旧城岗哨','f3.D',[7,11]],
    },
  },
  f3: {
    id: 'F03', floor: 3, name: '旧城岗哨', motto: '两盏岗灯，三条旧路',
    lines: [
      '#############',
      '#.U.#.G.#.Z.#',
      '#...#...#...#',
      '##.####d##Y##',
      '#..#O...#...#',
      '#L.........T#',
      '###.##.##.###',
      '#Ap.......qM#',
      '###.##.##.###',
      '#F.f#J..#g.C#',
      '#####...#####',
      '#.I.b.D....R#',
      '#############',
    ],
    points: {
      D: ['down','stairs','2F','回废弃军营','f2.U',[11,3]],
      J: ['pet','npc','咕叽','咕叽与小石甲'],
      F: ['book','skill','课本','旧教室技能书'],
      f: ['wisp','mob','魂火','游荡魂火'],
      I: ['vial','heal','小药','随身小药剂'],
      b: ['bat','mob','蝙蝠','灰翼蝙蝠'],
      R: ['seal','secret','封条','翘起的旧封条','secret.X',[4,6]],
      g: ['golem','hard','魔像','熔炉魔像'],
      C: ['wages','chest','宝箱','封存的军饷'],
      p: ['west','mob','西岗','西岗骸骨士兵'],
      q: ['east','mob','东岗','东岗骸骨士兵'],
      A: ['bladeGem','gem','剑晶','剑之结晶'],
      M: ['arcGem','gem','魔晶','魔力结晶'],
      L: ['postPurse','gold','金币','岗亭的零钱'],
      T: ['stele','task','守碑','守城碑'],
      O: ['clock','npc','老白','门卫老白'],
      d: ['lock','gate','双灯','军需库正门'],
      G: ['tag','equip','军牌','褪色的军牌'],
      U: ['main','stairs','正梯','去南厅','f4.D',[5,11]],
      Y: ['sideDoor','yellow','黄门','侧梯黄门'],
      Z: ['side','stairs','侧梯','去东廊','f4.Z',[10,12]],
    },
  },
  secret: {
    id: 'F03.arsenal', floor: 3, name: '地下军械库', motto: '旧王留下的守卫',
    lines: [
      '#######',
      '#..G..#',
      '#.....#',
      '###B###',
      '#.....#',
      '#.....#',
      '#..X..#',
      '#######',
    ],
    points: {
      B: ['zero','elite','零号','禁库守卫·零号'],
      G: ['watch','chest','怀表','旧王的怀表'],
      X: ['out','stairs','返回','旧城岗哨','f3.R',[11,12]],
    },
  },
  f4: {
    id: 'F04', floor: 4, name: '王城回廊', motto: '钥匙藏在另一把锁后面',
    lines: [
      '#############',
      '#C.X#E.M#..R#',
      '#...#...#...#',
      '##z##...##B##',
      '#...........#',
      '###.##.#.#.U#',
      '#H#.P....#..#',
      '#.###a##.#r##',
      '#Y#....#.w.G#',
      '#...#..#.####',
      '#s##..##..fT#',
      '#F##D.#hb.Z##',
      '#############',
    ],
    points: {
      D: ['main','stairs','正梯','南厅正梯','f3.U',[3,3]],
      Z: ['side','stairs','侧梯','东廊侧梯','f3.Z',[11,3]],
      s: ['armorer','mob','骸兵','骸骨士兵·南厅'],
      F: ['mail','equip','链甲','王城链甲'],
      Y: ['supply','yellow','黄门','补给室'],
      H: ['vitality','gem','命晶','生命结晶'],
      a: ['guardA','hard','甲','王城重甲卫兵·甲'],
      P: ['bottle','heal','血瓶','固定大血瓶'],
      b: ['bat','mob','蝙蝠','灰翼蝙蝠'],
      h: ['purse','gold','钱袋','遗落的钱袋'],
      f: ['wisp','mob','魂火','游荡魂火'],
      T: ['skewer','heal','烤串','末日烤串'],
      r: ['jailer','mob','骸兵','骸骨士兵·牢房'],
      w: ['wall','secret','松砖','旧牢房的墙缝'],
      G: ['silver','chest','银箱','旧牢房银箱'],
      z: ['centurion','elite','百夫','骸骨百夫长'],
      C: ['armor','chest','胸甲','百夫长的胸甲'],
      X: ['ruby','gem','赤晶','赤晶石'],
      M: ['rune','task','法阵','残缺法阵'],
      B: ['vaultDoor','blue','蓝门','王城库房蓝门'],
      R: ['redKey','key','红匙','王座红钥匙'],
      E: ['lift','stairs','货梯','第七号货梯','f7.E',[3,2]],
      U: ['up','stairs','5F','去城防箭阵','f5.D',[7,11]],
    },
  },
  f5: {
    id: 'F05', floor: 5, name: '城防箭阵', motto: '值班到今天的两个弓手',
    lines: [
      '#############',
      '####..U..#CG#',
      '#####..K##..#',
      '##..##W#F#d##',
      '#..........##',
      '#.####...B###',
      '#Y#A...##.#E#',
      '#.#.##.##.#X#',
      '#...#.....#.#',
      '#s#..p....#.#',
      '#.#H........#',
      '#t#...D..#..#',
      '#############',
    ],
    points: {
      D: ['down','stairs','4F','回王城回廊','f4.U',[12,5]],
      H: ['aid','task','救护','临时救护站'],
      p: ['vial','heal','小药','随身小药剂'],
      s: ['depot','mob','骸兵','骸骨士兵·靴柜'],
      t: ['boots','equip','军靴','远征军靴'],
      Y: ['west','yellow','黄门','西线掩体'],
      A: ['westArcher','mob','西弓','西垛骸骨弓手'],
      B: ['eastArcher','mob','东弓','东垛骸骨弓手'],
      F: ['banner','hard','旗官','魔王军掌旗官'],
      W: ['guardB','hard','乙','王城重甲卫兵·乙'],
      K: ['secondKey','key','黄匙','黄钥匙二'],
      d: ['hound','mob','猎犬','魔焰猎犬'],
      C: ['sapphire','gem','蓝晶','蓝晶石'],
      G: ['wages','chest','军饷','城防军饷'],
      X: ['sniper','elite','神射','失明的神射手'],
      E: ['feather','chest','长靴','无声者的长靴'],
      U: ['up','stairs','6F','去运货站','f6.D',[5,12]],
    },
    dangers: {
      A: {tiles: [[5,7],[6,7],[7,7]],damage: 18,title: '西垛向东'},
      B: {tiles: [[9,6],[8,6],[7,6]],damage: 18,title: '东垛向西'},
      X: {tiles: [[12,9],[12,10],[12,11]],damage: 24,title: '神射手向南'},
      F: {tiles: [[7,4],[10,6],[11,4]],aura: true,title: '旗帜覆盖乙、东弓与猎犬'},
    },
  },
  f6: {
    id: 'F06', floor: 6, name: '运货站', motto: '灯蛾照亮站台',
    lines: [
      '#############',
      '#.V.#..U.#.L#',
      '#...#....#..#',
      '##Y##.##.#m##',
      '#.....#..#..#',
      '#.P.#...S..C#',
      '#####..##.#.#',
      '#.Gn...#O...#',
      '####.#....#.#',
      '#.J..#.#.c..#',
      '#....#....#.#',
      '###..D..#..B#',
      '#############',
    ],
    points: {
      D: ['down','stairs','5F','回城防箭阵','f5.U',[7,3]],
      J: ['freightPay','chest','钱箱','站台钱箱'],
      O: ['postman','npc','老葛','信差老葛'],
      c: ['timetable','lore','时刻','十七年前的时刻表'],
      B: ['onion','heal','面包','葱香面包'],
      S: ['book','skill','手册','站务员保管的技能书'],
      C: ['offhand','chest','武器','旧行李装备箱'],
      m: ['dock','mob','苔泥','苔泥怪·北仓'],
      L: ['vitality','gem','命晶','生命结晶'],
      P: ['bottle','heal','血瓶','固定大血瓶'],
      Y: ['warehouse','yellow','黄门','旧护具仓'],
      V: ['sapphire','gem','蓝晶','蓝晶石'],
      G: ['fare','gold','零钱','旧车票袋'],
      n: ['cargo','mob','苔泥','苔泥怪·西仓'],
      U: ['up','stairs','7F','去配电室','f7.D',[6,12]],
    },
  },
  f7: {
    id: 'F07', floor: 7, name: '配电室', motto: '停了十七年的机器',
    lines: [
      '#############',
      '#E.I#..U#..R#',
      '#...#...#..Q#',
      '#.B...L.##g##',
      '#####.####..#',
      '####.F.#....#',
      '#V.#...#.#.f#',
      '#G.Y...#..#K#',
      '####d.e..####',
      '#..#........#',
      '#J....p.....#',
      '#..#..D..#..#',
      '#############',
    ],
    points: {
      D: ['down','stairs','6F','回运货站','f6.U',[8,3]],
      J: ['locker','task','旧柜','四格旧物柜'],
      p: ['vial','heal','小药','随身小药剂'],
      d: ['leftDog','mob','西犬','铜项圈猎犬·西'],
      e: ['rightDog','mob','东犬','铜项圈猎犬·东'],
      Y: ['repair','yellow','黄门','维修仓'],
      V: ['goggles','equip','护目','魔导护目镜'],
      G: ['funds','chest','工资','维修班欠薪'],
      f: ['wisp','mob','魂火','蓝芯魂火'],
      K: ['thirdKey','key','黄匙','黄钥匙三'],
      g: ['golem','hard','魔像','铸钢魔像'],
      Q: ['stone','chest','界石','界石一'],
      R: ['ruby','gem','赤晶','赤晶石'],
      F: ['core','elite','炉心','过载的炉心'],
      I: ['register','lore','登记','配电登记板'],
      B: ['firstBlue','key','蓝匙','蓝钥匙一'],
      L: ['power','switch','电杆','配电杆'],
      E: ['lift','stairs','货梯','去王城回廊','f4.E',[6,3]],
      U: ['up','stairs','8F','去私人藏馆','f8.D',[7,11]],
    },
    dangers: {
      de: {tiles: [[6,9]],rate: 0.08,title: '双犬夹击'},
    },
  },
  f8: {
    id: 'F08', floor: 8, name: '魔王私人藏馆', motto: '谁动了展柜里的剑',
    lines: [
      '#############',
      '#.S.#J..#..U#',
      '#...B...#...#',
      '##H###.###W##',
      '#...#.......#',
      '#...#.##..F##',
      '#...#..A.#K##',
      '###..O....###',
      '#Pd..#.#..eM#',
      '####....#Y###',
      '#L.m...p#..C#',
      '####..D.##.T#',
      '#############',
    ],
    points: {
      D: ['down','stairs','7F','回配电室','f7.U',[8,3]],
      O: ['curator','npc','馆长','馆长先生'],
      p: ['bottle','heal','血瓶','固定大血瓶'],
      m: ['slime','mob','苔泥','苔泥怪'],
      L: ['vitality','gem','命晶','生命结晶'],
      d: ['westDog','mob','猎犬','银项圈猎犬·剑廊'],
      e: ['eastDog','mob','猎犬','银项圈猎犬·杖廊'],
      P: ['bladeGem','gem','剑晶','剑之结晶'],
      M: ['arcGem','gem','魔晶','魔力结晶'],
      Y: ['storage','yellow','黄门','寄存柜黄门'],
      C: ['purse','chest','宝箱','拍卖会结余'],
      T: ['seam','secret','空鼓','反贴的寄存条','lost.X',[3,4]],
      H: ['herald','elite','赫尔','王座近卫·赫尔'],
      B: ['galleryDoor','blue','蓝门','展柜侧门'],
      S: ['sword','equip','断剑','魔王的断剑'],
      J: ['return','stairs','回梯','去遗址西台','f9.J',[3,5]],
      A: ['archer','mob','弓手','藏馆弓手'],
      F: ['banner','hard','旗官','王庭掌旗官'],
      K: ['fourthKey','key','黄匙','黄钥匙四'],
      W: ['guardC','hard','丙','王城重甲卫兵·丙'],
      U: ['up','stairs','9F','去决战遗址','f9.D',[7,11]],
    },
    dangers: {
      A: {tiles: [[7,7],[6,7]],damage: 18,title: '守廊弓手向西，止于墙'},
      F: {tiles: [[11,4]],aura: true,title: '旗帜覆盖丙'},
    },
  },
  lost: {
    id: 'F08.lost', floor: 8, name: '寄存室', motto: '逾期十七年的行李',
    lines: [
      '#####',
      '#.A.#',
      '#...#',
      '#...#',
      '##X##',
    ],
    points: {
      X: ['out','stairs','返回','藏馆寄存区','f8.T',[11,12]],
      A: ['luggage','chest','行李','逾期行李'],
    },
  },
  f9: {
    id: 'F09', floor: 9, name: '勇者与魔王的决战遗址', motto: '三条路都通向同一句证词',
    lines: [
      '#############',
      '#.B.#..U#..L#',
      '#...#...#V.p#',
      '##H##..O##Y##',
      '#J..........#',
      '#t.f##.###W##',
      '###.##A#R..##',
      '#K..##.##.###',
      '###..#.##.rG#',
      '###..#.##.###',
      '#P..#.....S.#',
      '#g....D.#...#',
      '#############',
    ],
    points: {
      D: ['down','stairs','8F','回藏馆东廊','f8.U',[11,2]],
      S: ['book','skill','残卷','没有落款的战法'],
      P: ['bottle','heal','血瓶','固定大血瓶'],
      g: ['satchel','chest','行囊','撤离行囊'],
      f: ['westWisp','mob','魂火','白芯魂火·西'],
      K: ['fifthKey','key','黄匙','黄钥匙五'],
      A: ['archer','mob','弓手','残垣弓手'],
      W: ['guardD','hard','丁','王城重甲卫兵·丁'],
      R: ['ruby','gem','赤晶','赤晶石'],
      r: ['eastWisp','mob','魂火','白芯魂火·东'],
      G: ['wages','chest','军饷','旧日军饷箱'],
      O: ['stranger','npc','无名','无名的冒险者'],
      t: ['latch','switch','拨闩','遗址西侧门闩'],
      J: ['return','stairs','回梯','回展柜侧廊','f8.J',[6,3]],
      H: ['echo','elite','残影','勇者的残影'],
      B: ['secondBlue','key','蓝匙','蓝钥匙二'],
      Y: ['supply','yellow','黄门','最后一间补给室'],
      V: ['sapphire','gem','蓝晶','蓝晶石'],
      L: ['vitality','gem','命晶','生命结晶'],
      p: ['vial','heal','小药','随身小药剂'],
      U: ['up','stairs','10F','去空王座','f10.D',[7,11]],
    },
    dangers: {
      A: {tiles: [[7,8],[7,9],[7,10]],damage: 18,title: '残垣弓手向南'},
    },
  },
  ring: {
    id: 'F09.treasury', floor: 9, name: '黎明宝库', motto: '从红门背后回来',
    lines: [
      '#####',
      '#.R.#',
      '##B##',
      '#...#',
      '#...#',
      '##X##',
    ],
    points: {
      X: ['out','stairs','返回','回王座厅','f10.V',[3,6]],
      B: ['treasury','blue','蓝门','额外宝库蓝门'],
      R: ['ring','chest','戒指','守望黎明的戒指'],
    },
  },
  f10: {
    id: 'F10', floor: 10, name: '空王座', motto: '最后一间密室',
    lines: [
      '#############',
      '#####.U.#####',
      '#####...#####',
      '######B######',
      '#.T#.....#O.#',
      '#....#.#....#',
      '#.V#.....#..#',
      '####.....####',
      '######R######',
      '##...#.#...##',
      '##.I.....L.##',
      '#####.D.#####',
      '#############',
    ],
    points: {
      D: ['down','stairs','9F','回遗址主区','f9.U',[8,3]],
      I: ['tablet','lore','铭文','王座入口铭文'],
      L: ['light','lore','灯窗','望向魔王城的灯窗'],
      R: ['seal','red','红门','王座入口'],
      T: ['roster','lore','名簿','授课名簿'],
      V: ['vault','stairs','宝库','下往黎明宝库','ring.X',[3,5]],
      O: ['bell','lore','铜铃','王座旁的铜铃'],
      B: ['boss','boss','王铠','空王座的铠甲'],
      U: ['up','stairs','11F','去襄阳城'],
    },
  },
}

export interface Site {
  id: string
  residentKey?: string
  scene: string
  code: string
  kind: Kind
  tag: string
  title: string
  pos: number
  target?: string
  landing?: number
  reinforcement?: Family
  light?: boolean
  role?: Role
  bottleHp?: number
}
export interface Scene {
  key: string
  floor: number
  name: string
  motto: string
  width: number
  height: number
  tiles: string
  sites: Site[]
  at: Map<number,Site>
  threats: { sources: string[]; cells: number[]; title: string; aura: boolean; damage: number; rate: number }[]
}

/** 策划坐标从 1 起，运行中使用场景内的线性位置。 */
function index(layout: Layout, [x, y]: XY) {
  return (y - 1) * layout.lines[0].length + x - 1
}

export const sites: Record<string, Site> = {}
export const scenes: Record<string, Scene> = {}
export const chiefs: Record<string, Site> = {}
for (const [key, layout] of Object.entries(layouts)) {
  const { floor, name, motto, lines } = layout
  const tiles = lines.join('').split('')
  const objects:Site[] = Object.entries(layout.points).map(([code, [uid, kind, tag, title, target, landing]]) => {
    const site:Site = {
      id: layout.id + '.' + uid, scene: key, code, kind, tag, title,
      pos: tiles.indexOf(code), target,
      landing: target && landing ? index(layouts[target.split('.')[0]], landing) : undefined,
    }
    if (chiefSites.has(key+'.'+code)) {
      site.role='chief'
      chiefs[key]=site
    }
    sites[key + '.' + code] = site
    return site
  })
  // 独立编号让原有掉落、随机种子和任务引用保持有效。
  for (const [code,x,y,family,rank] of ranks[key]??[]) {
    const pos=index(layout,[x,y])
    if (tiles[pos]!=='.' || sites[key+'.'+code]) throw new Error('守军与原有格子冲突 '+key+'.'+code)
    const [tag,unit]=units[family]
    const role=rank==='light'?undefined:rank
    const title=role==='chief'?chiefTitles[key]:role==='sentry'?'先锋·'+unit:unit
    const site:Site={
      scene:key,id:layout.id+'.ranks.'+code,code,pos,tag:role==='chief'?'守将':tag,title,
      kind:role?'hard':'mob',role,light:rank==='light',reinforcement:family,
    }
    if (role==='chief') chiefs[key]=site
    tiles[pos]=code
    sites[key+'.'+code]=site
    objects.push(site)
  }
  const at=new Map(objects.map(o=>[o.pos,o]))
  for (const [x,y,bottleHp] of bottlePlacements[key]??[]) {
    const pos=index(layout,[x,y])
    if (tiles[pos]!=='.' || at.has(pos)) throw new Error('血瓶与原有格子冲突 '+key+' '+x+','+y)
    const code='bottle-'+x+'-'+y
    const site:Site={
      id:layout.id+'.'+code,scene:key,code,pos,kind:'heal',tag:'血瓶',title:'地图血瓶',bottleHp,
    }
    sites[siteKey(site)]=site
    objects.push(site)
    at.set(pos,site)
  }
  const threats = Object.entries(layout.dangers ?? {}).map(([source, d]) => ({
    sources: [...source].map(c => key + '.' + c), cells: d.tiles.map(p => index(layout, p)),
    title: d.title, aura: !!d.aura, damage: d.damage ?? 0, rate: d.rate ?? 0,
  }))
  scenes[key] = { key, floor, name, motto, width: lines[0].length, height: lines.length, tiles:tiles.join(''), sites: objects, at, threats }
}

export function siteKey(s: Site) { return s.residentKey ?? s.scene + '.' + s.code }
export const siteAt = (s: Scene, pos: number) => s.at.get(pos)
export const isEnemy = (s: Site) => ['mob', 'hard', 'elite', 'boss'].includes(s.kind)
export const isOrdinary = (s: Site) => (s.kind==='mob' || s.kind==='hard') && s.role!=='chief'
export const isDoor = (s: Site) => ['red', 'blue', 'yellow'].includes(s.kind)
export const locationName = (s: Scene) => s.floor + 'F ' + s.name
