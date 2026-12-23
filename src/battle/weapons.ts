import { clamp, easeOut, type Beat } from './motion'

/** 图集前四行是打击与弹道，后四行按职业排列。以受击者为原点，命中时 t 为零。 */
export function weaponLight(c:CanvasRenderingContext2D,atlas:HTMLImageElement,b:Beat,t:number,job:number) {
  if (!atlas.naturalWidth || t>=1) return
  const side=b.side==='hero'
  const elapsed=clamp(t), phase=clamp(1+t)
  const cell=atlas.naturalWidth/4
  function stamp(id:number,x:number,y:number,size:number,alpha:number,angle=0) {
    if (alpha<=0 || size<1) return
    c.save()
    c.globalAlpha*=clamp(alpha)
    c.translate(Math.round(x),Math.round(y))
    c.rotate(angle)
    c.drawImage(atlas,id%4*cell,Math.floor(id/4)*cell,cell,cell,-size/2,-size/2,size,size)
    c.restore()
  }
  const {cue,label,skill}=b
  const fade=1-elapsed
  const land=easeOut(elapsed)
  const rise=Math.sin(Math.PI*phase/2)
  if (label==='灼烧') return
  if (b.guarded && t>=0) {
    stamp(12,-23,0,98+land*11,fade*.77)
    stamp(3,-36,2,62+land*36,1-2*elapsed)
    return
  }
  // 遗物追击保留独立弹道，不让法师跟着金羽或幻狼冲到敌人脚下。
  if (label==='狼群号角' || label==='金羽钱袋' || label==='折光棱镜') {
    const u=phase*phase
    const wolf=label==='狼群号角'
    stamp(wolf?14:label==='金羽钱袋'?13:7,(u-1)*198,14-Math.sin(u*Math.PI)*31,wolf?113:78,rise*clamp(1-t*3))
    return
  }
  // 增益从脚下或背后展开，尽量把脸和手中的武器留在中间。
  if (side && skill && (cue==='buff'||cue==='ward'||cue==='charge')) {
    const alpha=rise*clamp(fade*1.32)
    if (job===0) stamp(16,0,32-30*elapsed,84+rise*48,alpha,.15-.32*phase)
    else if (job===1 && skill==='D') stamp(21,34,-16-26*rise,42+rise*30,alpha)
    else if (job===1 && skill==='E') stamp(20,0,0,119+14*rise,alpha*.9)
    else if (job===1 && skill==='C') stamp(22,0,27-43*phase,123,alpha*.84)
    else if (job===3 && skill==='D') stamp(29,46+38*phase+58*land,-19,78+18*rise,alpha*.94)
    else if (job===3 && skill==='Y') stamp(31,46,12,88*rise,alpha*.94)
    else if (job===3 && skill==='A') stamp(28,0,10-12*rise,108+26*rise,alpha)
    else if (job===3 && skill==='B') stamp(12,8,8,126*rise,alpha*.65)
    else if (job===2) stamp(25,0,-17-23*phase,174,alpha)
    else stamp(job===1?4:12,0,0,115*rise,alpha*.85)
    return
  }
  if (!side && cue==='meteor') {
    // 王铠的蓄力法术落在玩家脚下。打断时结算不发出这次动作。
    stamp(22,0,26,123,rise*fade*.86)
    for (let i=-1;i<=1;i++) {
      const distance=Math.abs(i)
      stamp(10,i*41,-14-(1-phase*phase)*121-distance*14,139-distance*38,rise*clamp(1-t*1.8),-i*.23)
    }
    if (t>=0) stamp(6,0,17,68+62*land,fade)
  } else if (cue==='meteor') {
    if (t<=0) stamp(5,-t*93,-20+t*124,98,rise)
    else stamp(6,0,-4,97+55*land,fade*1.35)
  } else if (cue==='charge') {
    stamp(4,0,-8,110*rise,fade*.92)
  } else if (cue==='holy' || cue==='judgment') {
    if (side && job===3 && cue==='judgment') {
      stamp(30,0,-14-102*(1-phase*phase),139,rise*clamp(1-t*1.6),.35*(1-phase))
    } else if (cue==='holy') stamp(26,0,-37,160*rise,fade*.92)
    else {
      stamp(8,0,-44,85+rise*65,rise*fade*.82)
      stamp(10,0,-14+t*64,129,rise*clamp(1-t*2))
    }
  } else if (cue==='ward' || cue==='bash') {
    stamp(12,cue==='bash'?-32:0,0,114+13*land,rise*.85*fade)
  } else if (cue==='heal' || cue==='buff') {
    if (cue==='heal' && skill==='C') {
      stamp(24,0,-15-12*phase,86+98*rise,rise*fade)
      stamp(27,51,26-55*phase,62,rise*fade)
    } else stamp(cue==='heal'?9:22,0,12-25*(t+1),109,rise*fade*.84)
  } else if (cue==='curse') {
    stamp(11,0,-32+32*phase,89+land*33,rise*fade)
  } else if (cue==='spark' || cue==='bolt' || cue==='fire') {
    const u=clamp(1+t*(side?2.25:1))
    if (cue==='spark') stamp(side?23:15,0,-24,127,clamp(1-Math.abs(t)*2.4))
    else if (t<=0) {
      const arc=b.part && b.part%2===0?12:-21
      stamp(cue==='fire'?5:7,(u-1)*168,Math.sin(u*Math.PI)*arc,52,u*3,cue==='fire'?-2.35:0)
    }
  } else if (cue==='slash' || cue==='backslash' || cue==='thrust' || cue==='break' || cue==='pursuit' || cue==='counter' || cue==='heavy') {
    const progress=clamp((t+.41)/.74)
    const piercing=cue==='thrust'||cue==='pursuit'
    const facing=cue==='backslash'||cue==='counter'?-1:1
    const finisher=job===0 && skill==='X' && b.part===12
    const radius=finisher?161:cue==='break'?138:114
    stamp(piercing?2:side && cue!=='counter' && cue!=='break' && !finisher?0:1,
      -116+progress*115,0,radius,Math.min(progress*3,1-t*1.95),piercing?-.08:facing*(progress*1.39-.62))
    if (side && job===0 && t>=0) {
      if (skill==='D') stamp(18,0,0,70+74*land,fade)
      if (skill==='Y'||finisher) stamp(17,0,0,finisher?156:104,fade)
      if (skill==='C' && b.part && b.part%2===0) stamp(19,0,0,129,fade*.72)
    }
  }
  if (t>=0 && (b.critical || cue==='counter' || cue==='break' || cue==='heavy')) stamp(3,0,0,52+land*65,1-2.5*t)
}
