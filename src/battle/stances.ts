import { clamp, easeOut, melee, type Moment } from './motion'

/** 手的位置相对腰部所在的竖轴，第三项是武器相对握点的角度，单位为度。 */
type Grip = [x:number, y:number, degrees:number]
function stance(front:Grip, rear:Grip, lean=0, bend=0, stride=0, turn=0, power=0, nod=0) {
  return { front, rear, lean, bend, stride, turn, power, nod }
}
type Stance=ReturnType<typeof stance>
const ready = [
  stance([23,16,-42],[-18,19,154]),
  stance([24,16,19],[-16,18,30]),
  stance([24,17,16],[-9,14,-23]),
  stance([22,17,-8],[-16,16,156]),
]
const brace=stance([33,-3,5],[-19,14,193],-3,6,10,0,1,8)
const recoil=stance([27,0,-7],[-22,13,206],-6,8,9,0,1,12)
const drawBack=stance([27,9,-12],[-25,7,206],-4,6,8,0,.7,6)
const firstCut=stance([37,4,-9],[-23,17,178],6,4,13,0,.8)
const changeHands=stance([25,18,21],[-7,26,64],0,6,8,.26)
const returnCut=stance([16,23,26],[36,4,-13],6,3,13,1,1)
const thrustPrep=stance([8,18,-24],[25,-1,-46],-3,6,5,.72)
const thrust=stance([39,7,-6],[1,22,139],7,6,15,.3,1)
const riposte=stance([20,24,-18],[36,3,-11],7,5,14,1,1)

function blend(a:Stance,b:Stance,t:number):Stance {
  const n=clamp(t), k=n*n*(3-2*n)
  const mix=(x:number,y:number)=>x+(y-x)*k
  const grip=(g:Grip,h:Grip):Grip=>[mix(g[0],h[0]),mix(g[1],h[1]),mix(g[2],h[2])]
  return stance(grip(a.front,b.front),grip(a.rear,b.rear),mix(a.lean,b.lean),mix(a.bend,b.bend),
    mix(a.stride,b.stride),mix(a.turn,b.turn),mix(a.power,b.power),mix(a.nod,b.nod))
}

/** 拉开、出手、定格、随势收招。下一刀的起点与上一刀的收势共用同一姿态。 */
function action(job:number,m:Moment,wind:number,back:number) {
  const base=ready[job]
  const {cue}=m.beat
  const arc=(prep:Stance,hit:Stance,follow:Stance,end=base,start=base,peak=.5)=>{
    if (wind<peak) return blend(start,prep,wind/peak)
    if (wind<1) return blend(prep,hit,(wind-peak)/(1-peak))
    if (back<.35) return blend(hit,follow,back/.35)
    return blend(follow,end,(back-.35)/.65)
  }
  if (cue==='wolf' || cue==='victory') return base
  if (job===0) {
    if (cue==='buff') return arc(stance([15,5,-60],[-12,4,223],-4,7),
      stance([28,11,-32],[-25,9,198],4,1,9,0,1),stance([24,14,4],[-22,15,160],3))
    if (cue==='backslash') {
      return arc(stance([19,22,34],[13,26,48],-4,8,10,.45),returnCut,
        stance([13,22,14],[29,-6,-51],4,1,9,1,.5),m.chainNext?thrustPrep:base,m.chained?changeHands:base,.33)
    }
    if (cue==='thrust'||cue==='pursuit') {
      const dash=cue==='pursuit'
      return arc(stance([9,16,-12],[-18,12,188],-4,9,6), dash?
        stance([39,-2,-8],[32,17,-4],7,7,14,1,1):thrust,
        stance([32,12,-4],[-6,20,148],5,4,9),base,m.chained?thrustPrep:base,.48)
    }
    const high=cue==='break'
    return arc(stance([19,high?-12:-5,high?-127:-97],[-21,20,175],-4,high?8:5,4,0,.2,-7),
      firstCut,stance([29,18,32],[-17,23,123],5,6,11),m.chainNext?changeHands:base)
  }
  if (job===3) {
    if (cue==='ward') return arc(stance([22,10,8],[-14,14,167],0,5,4),brace,brace,m.keepShield?brace:base)
    if (cue==='bash') return arc(recoil,stance([39,4,7],[-19,19,168],7,6,14,0,.9),brace)
    if (cue==='judgment') return arc(stance([18,15,-18],[13,6,-65],-3,6,7,.6,.6),
      stance([21,21,-16],[20,-12,-85],0,0,8,.7,1,-13),stance([23,18,-9],[25,0,-50],2,3,9,.8,.6))
    if (cue==='counter') return arc(stance([23,17,-15],[4,28,56],-1,9,11,.6,.55),
      riposte,stance([17,22,-21],[27,-8,-58],4,2,11,1,.7),base,drawBack,.4)
    const high=cue==='heavy'
    // 同一把剑从后肩绕过头顶。用连续角度避免重斩起手时倒转。
    const raised=stance([22,19,-19],[-9,high?-9:1,high?250:225],-4,high?8:4,6,.3,.4,-6)
    return arc(raised,stance([18,21,-15],[35,6,354],7,6,13,1,1),
      stance([18,20,-9],[27,21,389],4,7,12,.9),stance(base.front,[-16,16,516]))
  }
  if (job===1) {
    if (cue==='charge'||cue==='buff') return arc(stance([18,19,28],[5,12,-18],-2,5,3,.6,.4,10),
      stance([23,-10,7],[-22,0,-43],-3,0,5,0,1,-12),stance([22,-6,15],[-18,5,-26],-2,0,4,0,.8,-8))
    if (cue==='meteor') return arc(stance([19,-12,-7],[-20,5,10],-4,1,6,0,1,-11),
      stance([32,14,81],[18,17,9],6,8,12,.7,1,14),stance([30,19,87],[14,20,16],5,7,10,.7,.5,9))
    // 飞弹在前半程蓄能，手腕送出杖尖后才飞向目标。
    const lift=cue==='frost'?-3:4
    const point=stance([33,lift,65],[-20,13,16],5,4,8,0,1,-3)
    const windup=stance([21,-5,8],[5,8,-21],-4,5,3,.5,.85,-7)
    if (wind<.33) return blend(base,windup,wind/.33)
    if (wind<.6) return blend(windup,point,(wind-.33)/.27)
    return blend(point,base,back)
  }
  const pray=stance([17,10,12],[6,9,-45],1,7,0,.6,.6,14)
  if (cue==='heal') return arc(pray,stance([19,-1,3],[4,6,-60],1,4,0,.55,1,13),
    stance([23,1,17],[-14,8,-55],-2,1,1,0,.85,-6))
  if (cue==='ward') return arc(pray,stance([24,0,6],[30,7,-68],4,3,8,.9,1),
    stance([23,2,9],[27,4,-54],1,5,6,.85,.8))
  if (cue==='judgment'||cue==='holy') return arc(pray,stance([25,-9,18],[20,-4,-52],-2,0,4,.85,1,-11),
    stance([30,1,36],[28,4,-13],2,2,6,1,.7))
  return arc(pray,stance([30,7,49],[21,12,-18],4,3,6,.8,1),stance([27,9,41],[15,17,-7],3,4,6,.6,.5))
}

/** 支撑脚、跨步、起跳与收势分开计算，受挡的一拍结束后直接从收盾姿态反击。 */
export function heroPose(job:number,m?:Moment,now=0) {
  let body=ready[job], x=0, y=0, flash=0, eyes=false
  if (!m) return { body,x,y,flash,eyes }
  const {beat:b,hit,start,end,hold}=m
  const wind=clamp((now-start)/(hit-start)), dt=now-hit
  const back=clamp((dt-hold)/(end-hit-hold))
  const step=Math.sin(Math.PI*wind), jump=Math.sin(Math.PI*back)
  if (b.side==='hero') {
    body=action(job,m,wind,back)
    if (melee(b.cue)) {
      const reach=b.cue==='bash'?134:b.cue==='pursuit'?140:127
      const drift=clamp((wind-.34)/.66)
      x=(m.chained?95:0)*(1-drift*drift) + reach*drift*drift - step*6
      x+=((m.chainNext?95:0)-reach)*back*back*(3-2*back)
      y=-(job===3?3:7)*step- (m.chainNext?1:6)*jump
    } else {
      y=-body.power*(job===1?9:job===2?3:0)
      eyes=job===2 && body.nod>6 || job===1 && b.cue==='charge' && body.power>.45
    }
  } else if (b.guarded && job===3) {
    const lift=m.raised?brace:blend(ready[3],brace,wind*1.35)
    body=dt<0 ? lift : dt<hold ? blend(brace,recoil,dt/hold) : blend(recoil,m.counterNext?drawBack:ready[3],back)
    x=-6*clamp(dt/42)*(1-easeOut(back))
  } else if (b.missed) {
    const evade=Math.sin(Math.PI*(now-start)/(end-start))
    x=-30*evade
    y=-13*evade
    body=blend(body,{...body,lean:-8,bend:5,stride:6},evade)
  } else if (b.damage!==undefined && dt>=0) {
    const flinch=1-easeOut(back)
    body=blend(body,{...body,lean:-7,bend:6,nod:-10},flinch)
    flash=(1-clamp(dt/120))*(b.guarded?.27:.74)
    x=-(b.guarded?4:b.critical?18:10)*flinch
  }
  return {body,x,y,flash,eyes}
}
