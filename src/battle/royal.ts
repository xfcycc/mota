import type { RoyalSound } from './sound'

export type RoyalCut='entrance'|'shatter'|'decree'|'kneel'
export const cuts:RoyalCut[]=['entrance','shatter','decree','kneel']
interface Scene {
  name:string
  title:string
  kicker:string
  length:number
  titleAt:number
  sounds:[number,RoyalSound][]
}

// 仅定义镜头内的时间。转场以战斗已经提交的阶段为准，不在演出中推算血量。
export const scenes:Record<RoyalCut,Scene>={
  entrance:{
    name:'入场',title:'空王座的铠甲',kicker:'王城守卫',length:5.8,titleAt:1.45,
    sounds:[[.12,'bell'],[1.28,'iron'],[2.35,'draw'],[3.18,'land']],
  },
  shatter:{
    name:'碎甲',title:'莱因哈特',kicker:'旧版教官　·　勇者',length:4.15,titleAt:1.19,
    sounds:[[.08,'iron'],[.62,'fracture'],[1.14,'break'],[1.56,'draw'],[1.96,'steel'],[2.26,'fall']],
  },
  decree:{
    name:'封门',title:'最后的命令',kicker:'转写　·　距离一臂',length:4.9,titleAt:1.95,
    sounds:[[.13,'draw'],[.86,'land'],[1.03,'rising'],[1.98,'burst'],[2.65,'bell'],[3.56,'echo']],
  },
  kneel:{
    name:'终局',title:'最后一课',kicker:'王座厅　·　密室',length:5.25,titleAt:2.24,
    sounds:[[.12,'echo'],[1.21,'iron'],[2.18,'fall'],[2.56,'oath'],[3.48,'bell']],
  },
}

type Brush=CanvasRenderingContext2D
type Box=[number,number,number,number]
// 图集上的裁切范围，按脚底对齐。跪姿保留更低的头部高度。
const poses:Box[]=[
  [38,15,338,353],[489,13,292,355],[865,4,365,365],
  [42,422,344,334],[415,413,400,332],[859,402,373,349],
  [68,790,298,389],[426,769,348,395],
]
const tau=Math.PI*2
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const progress=(t:number,a:number,b:number)=>clamp((t-a)/(b-a))
const ease=(n:number)=>1-(1-clamp(n))**3
const pulse=(t:number,start:number,duration:number)=>t<start?0:1-ease((t-start)/duration)
const noise=(i:number)=>Math.abs(Math.sin(i*17.37+2.71)*793.37)%1

function glow(c:Brush,x:number,y:number,r:number,color:string,alpha:number) {
  if (alpha<=0) return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color+'00')
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha=clamp(alpha)
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
  c.restore()
}
function ray(c:Brush,x:number,y:number,r:number,alpha:number,angle=0) {
  if (alpha<=0) return
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.globalAlpha=clamp(alpha)
  c.fillStyle='#fff8cc'
  c.beginPath()
  for (let i=0;i<8;i++){
    const radius=i%2?r*.055:i%4?r*.5:r
    c.lineTo(radius*Math.cos(i*tau/8),radius*Math.sin(i*tau/8))
  }
  c.closePath()
  c.fill()
  c.restore()
}

/** 两层刻度反向运行，中心保留给王铠。 */
function seal(c:Brush,t:number,x:number,y:number,r:number,intensity:number) {
  if (intensity<=0) return
  c.save()
  c.translate(x,y)
  c.rotate(t*.18)
  c.globalAlpha=intensity
  c.strokeStyle='#ffcf78'
  for (const size of [r,r*.96,r*.76]){
    c.beginPath()
    c.arc(0,0,size,0,tau)
    c.stroke()
  }
  for(let i=0;i<48;i++){
    c.rotate(tau/48)
    c.lineWidth=i%4?1.4:3
    c.beginPath()
    c.moveTo(0,-r*.93)
    c.lineTo(0,-r*(i%4?.89:.79))
    c.stroke()
    if (i%6===0) ray(c,0,-r,14,intensity)
  }
  c.rotate(-t*.43)
  c.lineWidth=1.4
  for(let j=0;j<2;j++){
    c.rotate(tau/12)
    c.beginPath()
    for (let i=0;i<6;i++) c.lineTo(r*.76*Math.cos(i*tau/6),r*.76*Math.sin(i*tau/6))
    c.closePath()
    c.stroke()
  }
  c.restore()
}

function impact(c:Brush,dt:number,y:number) {
  if (dt<0 || dt>1.25) return
  c.save()
  c.translate(0,y)
  c.globalAlpha=1-clamp(dt*1.4)
  c.strokeStyle='#ffe8a5'
  c.lineWidth=3
  c.beginPath()
  c.ellipse(0,0,44+275*ease(dt),9+36*ease(dt),0,0,tau)
  c.stroke()
  for(let i=1;i<=44;i++) {
    const x=(i%2?1:-1)*(42+(60+noise(i)*304)*dt)
    const h=(80+noise(i+55)*350)*dt-360*dt*dt
    if (h<0) continue
    c.globalAlpha=clamp(1-dt)
    c.fillStyle=i%3?'#ffc56a':'#fffada'
    c.fillRect(x,-h,2+i%4,3)
  }
  c.restore()
}

// 从破裂后的姿势分离冠、盔、拳套和护肩。每一块独立绕核心运动。
const fragments=[
  '565,769 659,769 650,852 572,854',
  '521,798 562,798 571,861 563,871 524,876',
  '659,797 704,797 701,879 658,878 649,855',
  '541,885 569,862 604,854 646,854 677,884 676,905 645,933 615,960 569,960 542,943',
  '459,897 533,897 541,938 517,963 483,980 458,979',
  '651,913 720,913 747,961 742,1003 678,1005 642,974',
  '426,977 479,980 524,1013 522,1067 426,1071',
  '682,1005 774,998 774,1079 680,1078',
  '476,1070 538,1063 541,1130 480,1132',
  '567,1054 651,1053 654,1096 621,1130 596,1164 565,1154 540,1096',
  '661,1071 695,1070 736,1083 740,1137 662,1118',
].map(points=>points.split(' ').map(p=>p.split(',').map(Number)))
function awaken(c:Brush,sheet:HTMLImageElement,t:number,spread:number) {
  c.save()
  c.translate(0,-182+Math.sin(t*3)*5)
  const size=1+.08*Math.sin(t*5)
  glow(c,0,0,167,'#ff7325',.84)
  for(let i=0;i<fragments.length;i++){
    const points=fragments[i]
    const dx=points.reduce((a,p)=>a+p[0]-601,0)/points.length
    const dy=points.reduce((a,p)=>a+p[1]-1005,0)/points.length
    const drift=spread*(.36+noise(i)*.18)
    c.save()
    c.translate(dx*(1+drift),dy*(1+drift)+Math.sin(t*3+i)*5)
    c.rotate(spread*(noise(15+i)-.5)*.82)
    c.translate(-601-dx,-1005-dy)
    c.beginPath()
    for (const [x,y] of points) c.lineTo(x,y)
    c.closePath()
    c.clip()
    c.drawImage(sheet,...poses[7],...poses[7])
    c.restore()
  }
  glow(c,0,0,92*size,'#ffb323',1)
  ray(c,0,0,81*size,1,Math.PI/2)
  ray(c,0,0,49*size,.88,Math.PI/4)
  c.restore()
}

/** 碎片先沿冲击方向抛出，触地后以较小的速度弹起。 */
const splitShield=[
  'M45 568L132 519 145 551 106 604 129 629 86 683 91 742Q42 697 45 568',
  'M132 519L207 548Q183 724 100 749L91 742 86 683 129 629 106 604 145 551Z',
]
function splinters(c:Brush,sheet:HTMLImageElement,t:number) {
  if(t<0 || t>2.25) return
  c.save()
  // 两片盾沿各以自己的重心翻转，沿原画上的裂纹分开。
  for(const [index,shard] of splitShield.entries()) {
    const direction=index===0?-1:1
    c.save()
    c.globalAlpha=1-progress(t,.52,1.02)
    c.translate(-61+direction*(27+t*312),-120-t*(index===0?270:180)+535*t*t)
    c.rotate(direction*t*4)
    c.translate(-128-direction*27,-632)
    c.clip(new Path2D(shard))
    c.drawImage(sheet,...poses[3],...poses[3])
    c.restore()
  }
  for(let i=0;i<25;i++){
    const vx=(i%2?-1:1)*(95+noise(i)*308),vy=-70-noise(19+i)*245
    const flight=(Math.sqrt(vy*vy+4*465*168)-vy)/930
    const bounce=t-flight
    const y=bounce<0?-168+vy*t+465*t*t:Math.min(0,-(vy+930*flight)*.32*bounce+465*bounce*bounce)
    const x=-58+vx*(Math.min(t,flight)+.46*Math.max(0,bounce))
    const scale=3+noise(i+8)*11
    c.save()
    c.globalAlpha=1-progress(t,1.24,2.24)
    c.translate(x,y)
    c.rotate(i+t*vx/54)
    c.fillStyle=i%3?'#412654':'#ffcf54'
    c.strokeStyle='#ffac43'
    c.lineWidth=1.5
    c.beginPath()
    c.moveTo(-scale,0)
    c.lineTo(.2*scale,-scale*.53)
    c.lineTo(scale,.66*scale)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  c.restore()
}

/** 旧剑鞘绕重心落地，盾后的停战徽章在落地前闪一次。 */
function regalia(c:Brush,t:number) {
  if (t<0) return
  const u=Math.min(1,t/.87)
  const bounce=clamp((t-.87)/.29)
  c.save()
  c.globalAlpha=1-progress(t,1.4,2.3)
  c.translate(55+123*u+31*bounce,-140-50*u+140*u*u-9*Math.sin(bounce*Math.PI)+46*bounce)
  c.rotate((u+bounce*.11)*1.42)
  c.fillStyle='#291331'
  c.fillRect(-8,-76,16,152)
  c.fillStyle='#783443'
  c.fillRect(-6,-75,11,146)
  c.fillStyle='#e4ac50'
  for (const y of [-76,-63,38,66]) c.fillRect(-9,y,18,y===-76?10:5)
  c.restore()
  c.save()
  c.globalAlpha=1-progress(t,1.23,1.78)
  c.translate(-92-105*u-17*bounce,-147-175*u+312*u*u-32*Math.sin(Math.PI*bounce))
  c.fillStyle='#621f36'
  c.strokeStyle='#ffce64'
  c.lineWidth=3
  c.beginPath()
  c.arc(0,0,16,0,tau)
  c.fill()
  c.stroke()
  ray(c,0,0,13,c.globalAlpha,Math.PI/2+t*5)
  glow(c,0,0,36,'#ffbd50',.29*c.globalAlpha)
  ray(c,0,0,64,pulse(t,.48,.6),.26)
  c.restore()
}

function guard(c:Brush,sheet:HTMLImageElement,id:number,offset=0) {
  const [x,y,w,h]=poses[id]
  c.drawImage(sheet,x,y,w,h,-w/2+offset,-h,w,h)
}

/** 720 高的舞台。人物按实际姿势切帧，场景、地面反光、碎片和逆光独立绘制。 */
export function paintThrone(c:Brush,hall:HTMLImageElement,sheet:HTMLImageElement,cut:RoyalCut,time:number,from:number,broken:boolean,quiet:boolean) {
  const w=720*c.canvas.width/c.canvas.height
  const narrow=w<810
  const t=quiet?scenes[cut].length-.75:time
  const entry=cut==='entrance', crack=cut==='shatter', core=cut==='decree', end=cut==='kneel'
  const hit=entry?3.18:crack?1.14:core?1.98:2.18
  const shock=quiet?0:pulse(t,hit,.47)
  const dark=core?progress(t,.2,1.88):end?1-progress(t,.35,2.5):crack?.35:0
  const zoom=1.06+.06*progress(t,0,5)+(entry?.24*(1-ease(t/2.6)):0)
  const width=Math.max(w,720*hall.naturalWidth/hall.naturalHeight)*zoom
  const height=width*hall.naturalHeight/hall.naturalWidth
  c.save()
  c.setTransform(c.canvas.height/720,0,0,c.canvas.height/720,0,0)
  c.fillStyle='#100c20'
  c.fillRect(0,0,w,720)
  c.translate(Math.cos(t*94)*shock*5,Math.sin(t*68)*shock*7)
  c.drawImage(hall,(w-width)*.5+(entry?Math.min(60,w*.056)*(1-ease(t/3)):0),(720-height)*.52,width,height)
  c.fillStyle='rgba(24,12,33,'+(.22+dark*.52)+')'
  c.fillRect(-10,-10,w+20,740)
  const x=w*(narrow?.5:.692)
  const floor=narrow?391:551
  const unit=Math.min(narrow?.79:1.12,w/(narrow?488:960))
  glow(c,w*.5,81,410,'#ffb050',.3*(1-dark))
  c.save()
  c.translate(x,floor)
  c.scale(unit,unit)
  const lift=core?ease((t-hit)/.7):end && from===2 ? 1-progress(t,.22,1.2):0
  const rise=core?progress(t,1.05,2.1):lift
  const spread=lift*(.24+.48*shock+.12*Math.sin(t*4))
  const focus=crack?progress(t,.3,1.18)*(1-progress(t,1.22,3.1)):rise
  seal(c,t,0,-181,185+35*focus,focus*.82)
  glow(c,0,-156,300,'#ff630e',.09+focus*.38)
  c.fillStyle='#140b23a8'
  c.beginPath()
  c.ellipse(0,0,142-lift*48,17,0,0,tau)
  c.fill()

  if(entry) {
    const step=progress(t,2.28,3.19)
    c.save()
    c.translate(43*(1-step),-14*Math.sin(step*Math.PI)+shock*5)
    c.rotate(.045*pulse(t,1.28,.4)-.067*pulse(t,2.35,.47))
    if (t<1.28) {
      guard(c,sheet,0)
      ray(c,-143,-224,25,.96*pulse(t,.57,.72))
    } else if (t<2.35) guard(c,sheet,1)
    else guard(c,sheet,2,8)
    c.restore()
    if (t>=2.35) ray(c,-155,-336,65,pulse(t,2.36,.74),-.6)
    impact(c,t-hit,0)
  } else if (crack) {
    if (t<.48) guard(c,sheet,2)
    else if (t<hit) {
      guard(c,sheet,3)
      glow(c,-84,-155,94,'#ffc03b',progress(t,.48,1.14))
      ray(c,-84,-155,79,progress(t,.7,1.15),-.93)
    } else {
      c.save()
      c.translate(shock*18,-shock*9)
      c.rotate(shock*.085)
      guard(c,sheet,t<1.8?4:5)
      c.restore()
      glow(c,-23,-158,58,'#ffa41c',.43)
      splinters(c,sheet,t-hit)
      regalia(c,t-hit-.23)
      impact(c,t-hit,-140)
      for(const side of [-1,1]) {
        const sweep=progress(t,side===1?1.48:1.68,side===1?2.02:2.22)
        if (sweep===0 || sweep===1) continue
        c.save()
        c.scale(side,1)
        c.globalAlpha=Math.sin(sweep*Math.PI)
        c.strokeStyle='#fff9b1'
        c.lineWidth=8
        c.shadowColor='#ff6816'
        c.shadowBlur=18
        c.beginPath()
        c.arc(0,-190,232,.25+sweep*1.2,1.7+sweep*.95)
        c.stroke()
        c.restore()
      }
    }
  } else if (core) {
    if (t<.85) guard(c,sheet,from===0?2:5)
    else if (t<hit) {
      guard(c,sheet,6)
      glow(c,-12,-212,144,'#ffae31',progress(t,.85,hit))
    } else {
      awaken(c,sheet,t,spread)
      glow(c,0,-180,358,'#ff8214',shock*.94)
    }
    impact(c,t-.85,0)
    impact(c,t-hit,-170)
  } else {
    if (t<1.21 && from===2) awaken(c,sheet,t,spread)
    else if (t<1.21) guard(c,sheet,from===1?5:2)
    else if (t<hit) {
      c.save()
      c.rotate(-.095*progress(t,1.62,hit))
      guard(c,sheet,6)
      c.restore()
    }
    else {
      // 王铠以剑撑地，胸前的母版暴露，最后的攻击在地图视角落下。
      const collapse=ease((t-hit)/.45)
      c.save()
      c.translate(-12*collapse,9*collapse)
      c.rotate(-.16*collapse)
      guard(c,sheet,6)
      const light=progress(t,2.2,4.1)
      glow(c,0,-212,112,broken?'#68eaff':'#ff8355',.24+.49*Math.sin(light*Math.PI))
      ray(c,0,-212,108,Math.sin(light*Math.PI),-.52)
      c.restore()
    }
    impact(c,t-hit,0)
  }
  c.restore()
  // 近景火星和远景浮尘使用不同速度，换场时不依赖随机种子。
  for(let i=1;i<=86;i++){
    const u=noise(i),p=(t*(.065+u*.1)+noise(i+11))%1
    const px=w*noise(i+6)+Math.sin(t+i*3)*31
    const py=690-p*652
    c.globalAlpha=Math.sin(p*Math.PI)*.84
    c.fillStyle=u>.6?'#ffe796':'#ffa347'
    c.fillRect(px,py,1+u*3,2+u*4)
    if(i%9===0) ray(c,px,py,7,Math.sin(p*Math.PI)*.72)
  }
  c.globalAlpha=1
  if (shock) {
    c.fillStyle='rgba(255,204,117,'+shock*(end?.15:.49)+')'
    c.fillRect(-8,-8,w+16,736)
  }
  c.restore()
}
