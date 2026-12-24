import type { Skill } from './model'

export const jobIcon = (j:number|null) => j===null?'traveler':'hero'+j
export const mentorIcon = (j:number) => 'tutor'+j
export const heroResource = ['dual','astral','grace','fortress']
export const skillIcon = (job:number,key:Skill) => 'skill.'+job+key
// 战斗动作图按落脚线对齐。画布和静态预览共用取帧范围，避开相邻角色的发梢。
export const actionAtlas = {size:1254, cell:313, top:[0,306,606,920], left:[0,313,627,946]}

interface Tile { sheet:string; cols:number; rows:number; index:number }
export const artSheet:Record<string,Tile>={}

/** 按图集里的实际行序登记。动画只在所属角色连续的帧内切换。 */
function register(sheet:string,cols:number,rows:number,names:string[],frames=1) {
  names.forEach((name,i)=>{if(name)artSheet[name]={sheet,cols,rows,index:i*frames}})
}
register('interface',5,5,[
  'tower','book','bag','face','letter',
  'journal','heart','coin','sword','staff',
  'shield','yellow','blue','red','ruby',
  'manual','map','wing','settings','sand',
  'notes','comet','torch','north','crest',
])
register('items',5,5,[
  'vial','potion','tonic','oil','revive',
  'bread','roast','onion','skewer','basket',
  'swordGem','magicGem','lifeGem','star','crown',
  'scroll','writ','pass','bell','safe',
  'anvil','paw','purse','horn','sapphire',
])
register('equipment',6,6,[
  'starter0','twin','starter1','starter2','starter3','coat',
  'steel0','steel1','steel2','steel3','hat','boots',
  'tag','watch','mail','plate','march','hush',
  'off0','off1','off2','off3','goggles','broken',
  'ring','seal0','seal1','seal2','seal3','compass',
  'lamp','gavel','cloak','ticket','tracks','roundTrip',
].map(id=>'gear.'+id))
register('lessons',4,6,['token','manualC','trace','manualD','relic','manualY']
  .flatMap(id=>[0,1,2,3].map(j=>'mentor'+j+'.'+id)))
register('relics',5,5,[
  'twinFlame','loneBlade','comet','prism','chalice',
  'hymn','oath','drum','ember','pendulum',
  'blank','thorns','fangs','dice','purse',
  'tide','keyring','mirror','wolf','rampart',
  'haste','frenzy','shell','hunt','rally',
].map((id,i)=>(i<19?'relic.':'affix.')+id))
register('skills',5,5,['ABCDXY','ABCDXYE','ABCDXY','ABCDXY']
  .flatMap((row,job)=>[...row].map(k=>skillIcon(job,k as Skill))))
register('electives',6,4,[0,1,2,3].flatMap(j=>[...'FGHIUV'].map(k=>skillIcon(j,k as Skill))))
register('caseBooks',6,4,[0,1,2,3].flatMap(j=>[...'FGHIUV'].map(k=>'elective'+j+'.case'+k)))
register('visitors',4,4,['guest1','guest2','guest4','guest3'],4)
register('festivalCast',4,4,['guest5','','','','guest0','','','','visitor1','visitor2','visitor4','visitor3',
  'visitor5','visitor0','catFamily','maskActor'])
register('mentors',2,2,[0,1,2,3].map(mentorIcon))
register('mentorMoves',12,4,['master0','master1','master2','master3'],12)
register('residents',12,7,[
  'guildmistress','clerk','grill',
  'baker','hostess','smith',
  'apprentice','scholar','herbalist',
  'dealer','xiaoman','jarl',
  'jelly','angler','granny',
  'porter','watchman','postman',
  'curator','stranger','novice',
],4)
register('foes',10,5,[
  'moss','bat','bone','dog','copper',
  'silver','fire','blueFire','whiteFire','bow',
  'libraryBow','ruinBow','guard','goldGuard','scarGuard',
  'golem','steelGolem','banner','royalBanner','zero',
  'captain','sniper','core','herald','echo',
].map(id=>'foe.'+id),2)
register('royal',4,4,['foe.throne','foe.shattered','foe.last'],4)
register('wayfarers',4,4,['traveler','hero0','hero3','sui'],4)
register('actions',4,4,['combat0','combat1','combat2','combat3'],4)
register('furnish',5,5,[
  'register','showSword','notice','statue','copperCrown',
  'bed','cat','kennel','oven','breadStand',
  'weapons','forge','keyStand','emptySafe','chair',
  'table','coatStand','cabinet','chart','diary',
  'grillStand','potions','broom','luggage','gear.eleventh',
])
register('objects',5,5,[
  'yellowDoor','blueDoor','redDoor','lift','gate',
  'crack','stele','rune','aid','timetable',
  'power','powered','locker','clipboard','window',
  'exhibit','spyglass','lectern','chime','throne',
  'exit','south','sealed','gap','helmet',
])
register('camp',8,7,[
  '','','','','','','','',
  'hero1','','','','','','','',
  'hero2','','','','','','','',
  '','','','','','','','',
  'chest','ajar','opened','emptyChest','crate','mapKey','mapPotion','mapCoin',
  'slime','bat','soldier','skeleton','guard','hound','flame','hat',
  'up','down','blueGem','boot','emptyCrate','pet','moth',
])

register('town',4,4,[
  'guild','bakery','inn','smithy','shop','palace','cityGate','house',
  'oak','appleTree','roses','hedge','fountain','streetLamp','pennants','wagon',
])
register('festival',4,4,['lamplighter','ferryman','sugarArtist','glowbug'],4)

// 地图与演示共用站立、迈步、招手和收脚四帧，案件头像由 Portrait 处理。
register('cityA',4,4,['sage','inspector','pupil','pupilFree'],4)
register('folk1',4,4,['florist','gardener','cadet','docker'],4)
register('folk2',4,4,['drummer','courier','ranger','botanist'],4)
register('folk3',4,4,['stargazer','officer','gemcutter','ringmaster'],4)
register('folk4',4,4,['miller','youngSage','instructor','apparition'],4)
register('guards',4,4,Array.from({length:8},(_,i)=>'chief.f'+(i+2)),2)
register('details',4,4,[
  'sweets','cordon','prints','brokenStatue','flowerStatue','bulletin','press','beacons',
  'pipe','linen','dummy','books','breakers','mirror','names','remains',
])
register('evidence',6,4,[
  'flyingSword','will','seal','warrant','crown','camera',
  'target','withdrawal','plate','manual','plug','coin',
  'lantern','finger','coil','record','breaker','photo',
  'blade','thread','badge','pin','box','hawthorn',
].map(k=>'case.'+k))

register('talismans',5,5,[
  'whetstone','crescent','spark','hourglass','chime',
  'candle','pennant','buckle','fury','ration',
  'padding','boots','hunter','execution','ward',
  'bandage','remedy','lifeline','focus','spike',
  'leech','heavy','plating','wrath','executioner',
].map((id,i)=>(i<21?'relic.':'affix.')+id))
register('emblems',4,4,[
  'affix.breaker','affix.regen','affix.parry','affix.drain',
  'affix.pursuit','affix.spikes','affix.blight','affix.endure',
  ...heroResource,'revival','leader','veteran','lens',
])

register('affixes',4,5,[
  'flash','winter','siege','double','boulder','temper','reforged','spring',
  'seal','siphon','rebirth','reflect','march','mire','tenacity','pierce','ambush','reprisal',
].map(id=>'affix.'+id).concat('tyrant','blades'))
