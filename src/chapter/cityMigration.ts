import { scenes, sites } from './content/tower'
import { empty, neighbors, route } from './world'
import type { Run } from './model'

// 旧主城以 25 为行宽。按地标而非宽高比例迁移，避免旧公会出口落入河里。
const oldSites:Record<number,string>={
  37:'U',90:'Y',92:'R',130:'P',185:'N',207:'o',241:'s',243:'F',256:'B',293:'H',
  315:'a',334:'A',335:'C',339:'S',343:'Q',365:'b',406:'I',418:'M',432:'m',487:'G',
  532:'w',680:'t',694:'l',762:'d',837:'e',
}
const oldPositions=Object.keys(oldSites).map(Number)
const distance=(a:number,b:number)=>Math.abs(a%25-b%25)+Math.abs(Math.floor(a/25)-Math.floor(b/25))

/** 只迁移读出的副本。按曾经走过的地标重连足迹，不增加新楼层、门或飞行入口。 */
export function upgradeCity(g:Run) {
  if(g.flags.twoBanks)return
  const history=g.walked.f1
  if(history){
    const city=scenes.f1
    if(!history.every(p=>Number.isInteger(p)&&p>=0&&p<25*35))throw new Error('旧主城足迹越界')
    if(g.scene==='f1'&&!history.includes(g.pos))throw new Error('旧主城落点缺少足迹')
    if(g.scene==='f1')delete g.strolling
    const traveler={...g,scene:'f1',strolling:undefined}
    const free=(pos:number)=>empty(traveler,city,pos)
    const landings=new Map<number,number>()
    for(const [key,old] of Object.entries(g.arrivals)){
      const door=sites[key]
      if(door?.scene!=='f1'||!door.target)continue
      if(!history.includes(old))throw new Error('旧主城入口缺少足迹')
      const landing=sites[door.target].landing!
      landings.set(old,landing)
      g.arrivals[key]=landing
    }
    function relocate(pos:number) {
      const landing=landings.get(pos)
      if(landing!==undefined)return landing
      const anchor=oldPositions.reduce((a,b)=>distance(a,pos)<=distance(b,pos)?a:b)
      const site=sites['f1.'+oldSites[anchor]]
      if(site.target)return sites[site.target].landing!
      if(free(site.pos))return site.pos
      // 黄门没开时只能落在门外，不能把玩家送进原来没开过的库房。
      if(site.code==='Y'||site.code==='R')return sites['f1.Y'].pos+city.width
      return neighbors(city,site.pos).find(free)??sites['hall.X'].landing!
    }
    const stops=[...new Set(history.map(relocate))]
    const walked=new Set<number>()
    for(const pos of stops){
      if(walked.size)for(const step of route(traveler,pos))walked.add(step)
      walked.add(pos)
      traveler.pos=pos
    }
    if(g.scene==='f1')g.pos=relocate(g.pos)
    g.walked.f1=[...walked]
    // 旧街道上的数个空地标记可能映到同一落点。先保留地标，再向周围空地分散。
    const marks=new Map<number,string>(),ground:[number,string][]=[]
    for(const [key,name] of Object.entries(g.marks)){
      if(!key.startsWith('f1:'))continue
      delete g.marks[key]
      const pos=Number(key.slice(3))
      if(oldSites[pos])marks.set(sites['f1.'+oldSites[pos]].pos,name)
      else ground.push([relocate(pos),name])
    }
    for(const [target,name] of ground){
      const candidates=new Set([target])
      for(const p of candidates){
        if(!marks.has(p)){marks.set(p,name);break}
        for(const n of neighbors(city,p))if(free(n))candidates.add(n)
      }
    }
    for(const [p,name] of marks)g.marks['f1:'+p]=name
  }
  g.flags.twoBanks=true
}
