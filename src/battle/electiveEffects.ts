import { clamp, easeOut, gap, selfCast, type Beat } from './motion'

const turn=Math.PI*2
const tones=[
  ['#6affff','#a193ff','#ffb04f','#6cffe3','#cd71ff','#82ceff'],
  ['#70edff','#8c9cff','#fc6aff','#80fff4','#b5a0ff','#54caff'],
  ['#ffeb85','#ff8044','#ff526e','#8cfbd2','#fff5aa','#ffc350'],
  ['#87dbff','#ffc658','#ff5534','#fcef9f','#fea03c','#59ffff'],
]
const star=new Path2D('M0-9 2-2 8 0 2 2 0 9-2 2-8 0-2-2Z')
const guard=new Path2D('M0-35Q15-25 29-26L26 6Q23 22 0 35Q-23 22-26 6L-29-26Q-15-25 0-35Z')
const wing=new Path2D('M0 0 Q-44-7-54-49 Q-45-37-23-31 Q-6-25 0 0 M-7-2Q-34 4-49-19Q-33-9-7-2')
const crescent=new Path2D('M-98 26Q-20-52 81-6Q-21-31-98 26')
const prism=new Path2D('M0-16 9 0 0 16-9 0Z')
const cross=new Path2D('M-4-17H4V-4H14V4H4V17H-4V4H-14V-4H-4Z')

/** 目标中心是原点，负时间为蓄势，0 为本段命中。只使用播放时钟，不改变战斗随机序列。 */
export function electiveEffect(c:CanvasRenderingContext2D,b:Beat,t:number,job:number) {
  if (!b.skill || b.side!=='hero' || (b.missed && t>=0)) return
  const i='FGHIUV'.indexOf(b.skill)
  if (i<0) return
  const color=tones[job][i], n=b.part??1, side=n%2?1:-1
  const wind=clamp(1+t), hit=easeOut(t), s=.5+wind*.5, flight=wind*wind
  c.save()
  c.globalAlpha*=clamp(wind*4)*clamp((1-t)*1.6)
  c.lineCap='round'
  c.shadowColor=color
  c.shadowBlur=7
  c.translate(0,-9)
  function stamp(path:Path2D,x:number,y:number,size:number,angle=0,fill='#fffce7',flip=1) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(size*flip,size)
    c.fillStyle=fill
    c.fill(path)
    c.strokeStyle=color
    c.lineWidth=1.7/size
    c.stroke(path)
    c.restore()
  }
  function stroke(path:Path2D,w:number) {
    c.lineWidth=w+2
    c.strokeStyle=color
    c.stroke(path)
    c.lineWidth=w
    c.strokeStyle='#ffffe8'
    c.stroke(path)
  }
  function arc(x:number,y:number,r:number,f=1,a=0) {
    const path=new Path2D()
    path.ellipse(x,y,r,r*f,a,0,turn)
    stroke(path,1)
  }
  function sparks(count:number,r:number,shape=star) {
    for (let j=0;j<count;j++) {
      const a=turn*j/count+t*.7+n
      stamp(shape,Math.cos(a)*r,Math.sin(a)*r,.35+.16*(j%3),a+1.57)
    }
  }
  if (job===0) {
    if (b.cue==='charge'||i===1) {
      for (const d of [-1,1]) {
        arc(0,23,48*s,.26,d*.23)
        stamp(crescent,d*(44-24*wind),-8,.57,d*1.4,color)
      }
      sparks(7,54-21*wind+24*hit)
    } else {
      const angle=[-.17,0,-.86,.5*side,n*1.24,-2.6][i]
      c.rotate(angle)
      if (i===0) {
        const p=new Path2D()
        p.moveTo(-gap*wind,0)
        p.lineTo(93*wind,0)
        stroke(p,1+4*(1-hit))
      }
      for (let j=0;j<(i===3?3:i===5?2:1);j++)
        stamp(crescent,90*(wind-1)+hit*22,j*12-4,s*(i===2?1.25:.85),j*(i===5?2.7:.06))
      if (t>=0) sparks(i===4?4:7,10+hit*48,prism)
    }
  } else if (job===1) {
    if (selfCast(b.cue)) {
      const r=i===2?65-54*wind:25+24*wind+hit*6
      arc(0,0,r,.96)
      arc(0,0,r+5,.48,-t*2)
      sparks(i===5?8:5,r,prism)
      if (i===5) stamp(guard,0,0,s,0,'#469dff42')
    } else {
      const x=(flight-1)*(gap-38), y=-Math.sin(wind*Math.PI)*(i===4?side*(30+6*n):28)
      if (t<0) {
        const p=new Path2D()
        p.moveTo(x-40,y+side*10)
        p.quadraticCurveTo(x-22,y-9,x,y)
        stroke(p,2)
      }
      if (i===3) {
        for (const d of [-1,1]) {
          const p=new Path2D()
          p.moveTo(-gap+32,0)
          p.lineTo(-92,d*36)
          p.lineTo(0,0)
          stroke(p,1)
        }
      }
      stamp(prism,x,y,i===4?.75:s*1.25,t*2+1.5)
      if (t>=0) {
        arc(0,0,12+hit*49,i===0 ? .55 : 1)
        sparks(i===2?12:5,12+hit*54,i===2?prism:star)
      }
    }
  } else if (job===2) {
    if (i===3 || b.cue==='heal') {
      for (const d of [-1,1]) stamp(wing,d*10,9,s,-d*(.25-hit*.7),'#ffffd4',d)
      stamp(cross,0,-19-28*hit,s)
    } else if (i===2) {
      sparks(6,50-42*wind+hit*29,prism)
      stamp(star,0,-24,1.9*s)
    } else if (i===1) {
      arc(0,25,43*s,.24)
      for (let j=0;j<4;j++) stamp(prism,(j-1.5)*19,14-30*hit-12*Math.sin(t*4+j),s*.7,0,'#ffbe51')
    } else {
      const x=i===5?0:(wind-1)*(gap-40)
      if (i===5) {
        const bolt=new Path2D('M16-116 -3-66 9-70 -8-34 3-35 0 5')
        stroke(bolt,4*(1-hit)+1)
      }
      stamp(star,x,-Math.sin(wind*Math.PI)*24,s*2.1,t*3)
      arc(x,0,15+hit*38,1)
      if (t>=0) sparks(6,54*hit)
    }
  } else if (i===2) {
    for (let j=0;j<3;j++) arc(12+(j+hit)*19,0,21+j*9,.42,1.57)
  } else if (i===3) {
    stamp(cross,0,-28-18*hit,1.35)
    arc(0,23,46*s,.25)
    sparks(7,38+hit*24)
  } else {
    const ram=i===1 || i===4
    const x=ram?(wind-1)*116:14
    stamp(guard,x,-1,s*(i===5?1.5:1.13),ram?-.22:0,color+'40')
    stamp(prism,x,-4,s)
    if (ram) {
      for (const y of [-20,0,20]) {
        const p=new Path2D()
        p.moveTo(x-95,y+13)
        p.lineTo(x-12,y)
        stroke(p,i===4?2:1)
      }
    } else if (i===0) {
      for (const d of [-1,1]) stamp(guard,d*41,5,.7*s,d*.2,'#4063ac55')
    } else sparks(10,59*s,prism)
    if (t>=0) arc(0,20,16+hit*62,.38)
  }
  c.restore()
}
