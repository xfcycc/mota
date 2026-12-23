export const floors = [
  { name: '余烬门厅', rows: [
    '###########',
    '#r..#..h.>#',
    '#.s.#.###.#',
    '#......s..#',
    '#####Y#####',
    '#k..#....h#',
    '#.#.#.###.#',
    '#...Y...s.#',
    '#.###.###.#',
    '#...k..b..#',
    '###########'] },
  { name: '苔影回廊', rows: [
    '###########',
    '#h..#..g.>#',
    '#.#.#.#####',
    '#.s.Y....h#',
    '#.###.###.#',
    '#..r#..g..#',
    '###.#.#####',
    '#...#.u..b#',
    '#..##.###.#',
    '#<..k.....#',
    '###########'] },
  { name: '灰冠王座', rows: [
    '###########',
    '#h..#.RX..#',
    '#.#.#.#.#.#',
    '#.g...#...#',
    '#.###B#####',
    '#..r#...h.#',
    '###.#.###.#',
    '#..c#...g.#',
    '#..##.###.#',
    '#<....s..u#',
    '###########'] }
]
export const names: Record<string,string> = { H:'守塔骑士', '#':'石墙', '.':'地板', k:'黄钥匙', u:'蓝钥匙', c:'红钥匙', Y:'黄铜门', B:'苍蓝门', R:'赤铜门', h:'生命药水', r:'赤晶石', b:'蓝晶石', s:'苔泥怪', g:'骸骨守卫', X:'灰冠魔王', '>':'上行阶梯', '<':'下行阶梯' }
export const keys = [
  {item:'k',door:'Y',color:'yellow'}, {item:'u',door:'B',color:'blue'}, {item:'c',door:'R',color:'red'}
] as const
export const enemies: Record<string,{hp:number,atk:number,def:number}> = {
  s:{hp:17,atk:9,def:3}, g:{hp:30,atk:15,def:6}, X:{hp:60,atk:19,def:8}
}
/** 创建从一层入口出发的独立游戏状态。 */
export function newGame() {
  return { version:1, floor:0, pos:100, hp:100, atk:10, def:5, yellow:0, blue:0, red:0, removed:[[] as number[],[] as number[],[] as number[]], won:false }
}
export type Game = ReturnType<typeof newGame>
/** 根据当前楼层和已消耗对象返回格子内容。 */
export function tile(g:Game, p:number) {
  return g.removed[g.floor].includes(p) ? '.' : floors[g.floor].rows[Math.floor(p/11)]?.[p%11] ?? '#'
}
/** 根据双方属性计算先攻伤害、反击伤害和预计总损血。 */
export function duel(g:Game, id:string) {
  const e=enemies[id], hit=Math.max(0,g.atk-e.def), counter=Math.max(0,e.atk-g.def)
  const loss=hit ? (Math.ceil(e.hp/hit)-1)*counter : Infinity
  return { hit,counter,loss,allowed:loss<g.hp }
}
/** 搜索到指定终点的四向路径，中间仅允许经过空地。 */
export function route(g:Game, target:number): number[] | null {
  const queue=[g.pos], parent=new Map<number,number>([[g.pos,-1]])
  for(let i=0;i<queue.length;i++) {
    const p=queue[i]
    if(p===target) {
      const path:number[]=[]
      for(let q=p;q!==g.pos;q=parent.get(q)!) path.unshift(q)
      return path
    }
    for(const d of [-11,1,11,-1]) {
      const q=p+d, t=tile(g,q)
      if(parent.has(q)||t==='#'||(q!==target && t!=='.')) continue
      parent.set(q,p)
      queue.push(q)
    }
  }
  return null
}
/** 消耗当前楼层对象并移动到该格。 */
export function consume(g:Game,p:number) {
  g.removed[g.floor].push(p)
  g.pos=p
}
/** 执行相邻格的非战斗动作，返回反馈文字。 */
export function step(g:Game,p:number):string {
  const t=tile(g,p)
  if(t==='#') return '前方是石墙'
  if(t==='.') { g.pos=p; return '' }
  if(t==='>' || t==='<') {
    g.floor+=t==='>'?1:-1
    g.pos=floors[g.floor].rows.join('').indexOf(t==='>'?'<':'>')
    return '抵达'+floors[g.floor].name
  }
  const door=keys.find(key=>key.door===t)
  if(door) {
    if(!g[door.color]) return '需要一把'+names[door.item]
    g[door.color]--
    consume(g,p)
    return '开启'+names[t]+' · '+names[door.item]+' −1'
  }
  const key=keys.find(key=>key.item===t)
  if(key) g[key.color]++
  if(t==='r') g.atk+=2
  if(t==='b') g.def+=2
  if(t==='h') g.hp+=35
  consume(g,p)
  return ({r:'拾取赤晶石，攻击 +2', b:'拾取蓝晶石，防御 +2', h:'饮下药水，生命 +35'} as Record<string,string>)[t] ?? '拾取'+names[t]
}
