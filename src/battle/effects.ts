import { clamp, easeOut, forceful, gap, melee, selfCast, target, type Beat, type Moment } from './motion'
import { drawSpell } from './spells'
import { weaponLight } from './weapons'
import { electiveEffect } from './electiveEffects'

type Brush = CanvasRenderingContext2D
const white = '#fffef2'
const blue = ['#2458b9','#28d7ff','#bcffff']
const gold = ['#be4917','#ffaf1a','#ffef76']
const red = ['#a62849','#ff5b49','#ffba72']
const jade = ['#116691','#1aebb8','#baffec']
const star = 'M0 -14 Q2 -2 11 0 Q2 2 0 14 Q-2 2 -11 0 Q-2 -2 0 -14'

function fill(c: Brush, path: string, color: string, rim?: string, width=2) {
  const p=new Path2D(path)
  if (rim) {
    c.lineWidth=width
    c.strokeStyle=rim
    c.stroke(p)
  }
  c.fillStyle=color
  c.fill(p)
}

/** 固定角度与初速，冲击火星沿各自轨迹减速下落。 */
function burst(c: Brush, t: number, ink: string[], big: boolean) {
  const p=easeOut(t), radius=big?80:58
  c.save()
  c.globalAlpha*=1-t*t
  for (let n=0; n<(big?17:10); n++) {
    const a=n*2.4+.24
    const d=radius*(.16+p*(.4+n%4*.19))
    c.save()
    c.translate(Math.cos(a)*d,Math.sin(a)*d*.87+24*t*t)
    c.rotate(a)
    const scale=(1-t)*(.55+n%3*.31)
    c.scale(scale,scale)
    fill(c, n%4===1?star:'M-15 0L4 -2 9 0 4 2Z',n%2?white:ink[2],ink[n%2],2.4)
    c.restore()
  }
  c.scale(1-p*.99,1-p*.99)
  c.scale(big?1.02:.83,big?1.02:.83)
  fill(c,'M-43 7L-14 -3 -24 -32 -4 -14 12 -42 13 -12 44 -17 18 1 33 21 7 12 -4 39 -11 14 -30 21 -20 8Z',ink[2],ink[1],5)
  c.scale(2.4,2.4)
  fill(c,star,white)
  c.restore()
}

function shield(c: Brush, t: number) {
  c.save()
  c.translate(-30+easeOut(t)*5,4)
  const s=1.1-.18*easeOut(t)
  c.scale(s,s)
  c.globalAlpha*=clamp((1-t)*2.2)
  c.strokeStyle='#dfffff'
  c.lineWidth=4*(1-t)
  c.beginPath()
  c.arc(0,0,33+easeOut(t)*29,0,Math.PI*2)
  c.stroke()
  c.shadowBlur=12
  c.shadowColor='#6ce5ff'
  const face='M0 -36 Q12 -26 30 -26 C30 5 25 22 0 36 C-25 22 -30 5 -30 -26 Q-12 -26 0 -36Z'
  fill(c,face,'#fff7a0','#205490',5)
  c.shadowBlur=0
  c.scale(.82,.82)
  fill(c,face,'#3bcfff','#136cc1',3)
  fill(c,'M0 -33 L0 33 Q-27 18 -27 -22Z','#2f84dc')
  c.scale(1.7,1.7)
  fill(c,star,white,'#fff08b')
  c.restore()
}

/** 双刀左右交叉，破甲下劈，追击是贯穿目标的两道金色刀痕。 */
function blade(c: Brush, b: Beat, t: number, ink: string[]) {
  if (t<-.38) return
  const sweep = easeOut((t+.38)/.58)
  const rising = b.cue==='backslash'||b.cue==='counter'
  const thrust = b.cue==='thrust'||b.cue==='pursuit'
  c.save()
  c.globalAlpha*=Math.min(sweep*1.4,clamp(1-t*1.35))
  if (thrust) {
    c.translate(-80+95*sweep,0)
    c.rotate(b.cue==='pursuit'?-.18:.05)
    if (b.cue==='pursuit') {
      fill(c,'M-204 -10L-42 -19 41 -17 -52 -13Z M-165 25L-10 10 35 12 -24 18Z',ink[2],ink[0])
    }
    fill(c,'M-157 0L-21 -10 78 0 -21 10Z',ink[1],ink[0])
    fill(c,'M-152 0L-17 -4 72 0 -17 4Z',white)
  } else {
    c.translate(-72+80*sweep,0)
    if (rising) c.scale(1,-1)
    c.rotate((b.cue==='break'?1.33:.66)+.42*(sweep-1))
    c.scale(.44+.36*sweep,forceful(b.cue)?1:.78)
    fill(c,'M-104 -30Q-10 14 87 -15Q-5 44 -104 -30Z',ink[1],ink[0],3)
    fill(c,'M-102 -29Q-20 12 83 -14Q-1 31 -102 -29Z',white)
    fill(c,'M-73 1Q-9 34 51 8Q-11 41 -73 1Z',ink[2],ink[0],1)
  }
  c.restore()
}

function projectile(c: Brush, b: Beat, t: number, ink: string[]) {
  if (t>0) return
  const p=clamp(1+t)
  c.save()
  c.globalAlpha*=clamp(p*5)
  c.translate((gap-25)*(p-1),-Math.sin(p*Math.PI)*16)
  if (b.cue==='arrow') {
    fill(c,'M-63 0L-71 -6 -58 -6 -52 -2 -14 -2 -17 -8 3 0 -17 8 -14 2 -52 2 -58 6 -71 6Z',white,'#67424e',3)
  } else if (b.cue==='spark') {
    fill(c,'M-12 -17L-57 6 -35 7 -68 26 -5 0 -25 -4Z',white,blue[0],4)
    fill(c,star,white,blue[1],3)
  } else {
    fill(c,'M-58 -10L-22 -8Q10 -28 13 0Q8 26 -23 9L-48 12 -35 3Z',ink[1],ink[0],3)
    fill(c,'M-34 0Q10 -16 8 1Q6 12 -34 0',ink[2])
  }
  c.restore()
}

function effect(c: Brush, b: Beat, t: number, job?:number, atlas?:HTMLImageElement) {
  const cue=b.cue
  const ink=cue==='counter'||cue==='pursuit'||cue==='heavy'||b.critical ? gold
    : cue==='backslash' ? jade : b.side==='foe' && cue!=='spark' ? red : blue
  if (t>=0 && b.missed) return
  const illustrated=!!(atlas?.naturalWidth && job!==undefined)
  if (illustrated) {
    weaponLight(c,atlas!,b,t,job!)
    if (['狼群号角','金羽钱袋','折光棱镜'].includes(b.label)) {
      if (t>=0) burst(c,t,ink,false)
      return
    }
  }
  if (job===3 && b.side==='foe' && b.guarded) {
    // 攻击停在实际盾沿。保留骑士的红金盾和后撤动作，不再用另一面大盾盖过角色。
    c.translate(-48,-7)
    if (t>=0) {
      c.scale(.7,.7)
      burst(c,t,gold,false)
      return
    }
  }
  if (t>=0 && b.guarded) {
    shield(c,t)
    c.translate(-50,0)
    burst(c,t,blue,false)
    return
  }
  if (melee(cue)) {
    if (cue==='bash') {
      if (t>=0 && !(job===3 && b.side==='hero')) shield(c,t)
    } else if (cue==='bite') {
      if (t>=-.35 && t<.45) {
        c.globalAlpha*=clamp(1-t*2.2)
        for (const d of [-1,1]) {
          c.save()
          c.scale(1,d)
          c.translate(0,-8+Math.min(0,t)*100)
          fill(c,'M-34 -19Q0 -36 34 -19L23 9 15 -12 6 1 0 -14 -8 2 -16 -11 -24 11Z',white,red[0],3)
          c.restore()
        }
      }
    } else if (cue!=='hit' && !illustrated) blade(c,b,t,ink)
  } else if (cue==='arrow'||cue==='fire'||cue==='spark') {
    if (cue==='arrow' || !illustrated && b.label!=='灼烧') projectile(c,b,t,ink)
  } else {
    if (illustrated && (cue==='ward' || cue==='buff' || cue==='curse' || b.skill==='D' && cue==='charge')) return
    if (illustrated && (cue==='judgment' || cue==='meteor'||cue==='holy'||cue==='bolt')) {
      if (t>=0) burst(c,t,cue==='bolt'?ink:gold,cue==='judgment'||cue==='meteor')
      return
    }
    const cast=b.side==='hero' && (job===1||job===2) && (cue==='bolt'||cue==='frost')
    if (cast && t<0) t*=2.5
    drawSpell(c,cue,t,selfCast(cue)?0:cast?gap-37:gap)
    return
  }
  if (t>=0) burst(c,t,ink,forceful(cue)||!!b.critical)
}

/** 飘字保留到下一段，连斩时交错排布，不盖住出招者或招式名。 */
function number(c: Brush, b: Beat, t: number, reduced: boolean, lane: number) {
  const value=b.missed?'闪避':b.healed?'+'+b.healed:b.shield?'盾 +'+b.shield:
    b.damage!==undefined ? (b.guarded?'格挡 ':b.critical?'暴击 ':'')+(b.damage?'−'+b.damage:b.absorbed?'吸收 '+b.absorbed:'免伤') : ''
  if (!value) return
  const guard=b.guarded || b.shield || (!b.damage && b.absorbed)
  const big=!guard && (forceful(b.cue)||b.critical)
  const color=b.healed?'#aaff80':guard||b.missed?'#a1faff':big?'#ffe65c':b.side==='foe'?'#ffab91':white
  c.save()
  c.globalAlpha*=clamp((1-t)*3.2)
  const x = lane*(value.length<5?23:13)
  c.translate(x, -50-(reduced?0:25*easeOut(t))+(lane>0?9:0))
  const pop=reduced ? 1 : 1+.22*Math.sin(Math.PI*clamp(t*4))
  c.scale(pop,pop)
  c.lineJoin='round'
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='1000 '+(value.length>5?17:big?26:22)+'px system-ui, sans-serif'
  c.lineWidth=5
  c.strokeStyle=big?'#82251e':'#1c1731'
  c.strokeText(value,0,0)
  c.fillStyle=color
  c.fillText(value,0,0)
  if (b.absorbed && b.damage) {
    c.font='bold 14px system-ui, sans-serif'
    c.strokeText('吸收 '+b.absorbed,0,20)
    c.fillStyle='#acefff'
    c.fillText('吸收 '+b.absorbed,0,20)
  }
  c.restore()
}

export const width=424, height=200
export function drawEffects(c: Brush, moments: Moment[], now: number, reduced: boolean, job?:number, atlas?:HTMLImageElement, character?:Brush) {
  c.clearRect(0,0,width,height)
  c.lineJoin='round'
  const remaining=moments[moments.length-1].end-now
  for (const [i,m] of moments.entries()) {
    const {beat,start,hit}=m
    if (start>now || now-hit>=500) continue
    const left=target(beat)==='hero'
    const delta=now-hit
    const center=(width+(left?-gap:gap))/2
    const alpha=clamp(remaining/90)
    if (!reduced && delta<360) {
      // 祷言的羽翼、祝福的日轮画在人物身后，治疗数字始终在最上层。
      const under=job===2 && beat.side==='hero' && (beat.skill==='C'||beat.skill==='D')
      const layer=under && character ? character:c
      layer.save()
      if (layer===character) layer.globalCompositeOperation='destination-over'
      layer.globalAlpha=alpha
      layer.translate(center,124)
      if (beat.side==='foe') layer.scale(-1,1)
      const t=delta/(delta<0?hit-start:360)
      if (job!==undefined && beat.skill) electiveEffect(layer,beat,t,job)
      effect(layer,beat,t,job,atlas)
      layer.restore()
    }
    if (delta>=0) {
      c.save()
      c.globalAlpha=alpha
      c.translate(center,124)
      const combo = (i>0 && hit-moments[i-1].hit<400) || (i+1<moments.length && moments[i+1].hit-hit<400)
      const lane = combo ? (i%2 ? 1:-1) : 0
      number(c,beat,delta/(combo?350:500),reduced,lane)
      if (beat.recovered) {
        c.translate(left?0:-gap,30)
        number(c,{side:'hero',cue:'heal',label:'恢复',healed:beat.recovered},delta/400,reduced,-lane)
      }
      c.restore()
    }
  }
}
