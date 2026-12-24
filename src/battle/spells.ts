import type { SoundCue } from './sound'

const star = 'M0-12 Q1-2 9 0 Q1 2 0 12 Q-1 2-9 0 Q-1-2 0-12Z'
const shard = 'M0-11 L5 3 0 10-5 3Z'
const cross = 'M-3-9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z'
const arrow = 'M-9 7V0L0-8 9 0V7L0 0Z'
const turn = 2 * Math.PI
const white = '#ffffee'

/** 以目标中心为原点。t 从 -1 蓄势到 0 命中，再到 1 消散，distance 为双方间距。 */
export function drawSpell(ctx: CanvasRenderingContext2D, cue: SoundCue, t: number, distance: number) {
  if (t <= -1 || t >= 1) return
  const p = (1 + t) / 2
  const hit = Math.max(0, t)
  const spread = 1 - (1 - hit) ** 3
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.globalAlpha *= Math.min(1, p * 6, (1 - t) * 1.8)

  // 符号用固定宽度的描边，缩到火花大小时仍能从亮色背景分辨。
  function mark(shape: string, x: number, y: number, size: number, fill: string, rim: string, angle = 0) {
    if (size < 1) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(size / 10, size / 10)
    const path = new Path2D(shape)
    ctx.strokeStyle = rim
    ctx.lineWidth = 26 / size
    ctx.stroke(path)
    ctx.fillStyle = fill
    ctx.fill(path)
    ctx.restore()
  }

  function glow(x: number, y: number, r: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = light
    ctx.fillRect(x-r, y-r, r*2, r*2)
  }

  function trace(path: Path2D, width: number, color: string, inner: string) {
    ctx.lineWidth = width + 2.5
    ctx.strokeStyle = color
    ctx.stroke(path)
    ctx.lineWidth = width
    ctx.strokeStyle = inner
    ctx.stroke(path)
  }

  function ring(y: number, r: number, height: number, color: string) {
    const path = new Path2D()
    path.ellipse(0, y, r, height, 0, 0, turn)
    trace(path, 1.6, color, white)
    return path
  }

  function burst(radius: number, color: string, core: string) {
    if (t < 0) return
    const flash = radius * (1 - spread)
    glow(0, 0, radius * .75, color + '9c')
    mark(star, 0, 0, flash * .8, core, color, .75)
    mark(star, 0, 0, flash, white, color)
    for (let i = 0; i < 9; i++) {
      const a = i * turn / 9 + .32
      const r = radius * (.25 + spread * (.68 + (i % 3) * .16))
      mark(i % 2 ? shard : star, Math.cos(a)*r, Math.sin(a)*r*.74,
        (i % 3 + 4) * (1 - hit), i % 2 ? core : white, color, a + 1.57)
    }
  }

  if (cue === 'bolt' || cue === 'meteor' || cue === 'frost' || cue === 'wolf') {
    const meteor = cue === 'meteor', wolf = cue === 'wolf', ice = cue === 'frost'
    const [rim, core, size]: [string, string, number] = meteor ? ['#b33365','#ffb52b',19]
      : wolf ? ['#c56c0f','#ffed64',8]
      : ice ? ['#2854bc','#60f6ff',11] : ['#632dca','#e587ff',12]
    // 飞行轨迹和尾迹共用曲线，命中后尾巴向落点收拢。
    if (t < .24) {
      const head = Math.min(1, (1+t) ** 1.4)
      const tail = Math.max(0, head - (ice ? 1 : .5) * (1 - hit/.24))
      const x = (u: number) => (u-1) * (meteor ? 61 : distance-27)
      const y = (u: number) => meteor ? (u-1)*99 : -(1-u)*(wolf ? 34 : 8) - Math.sin(u*Math.PI)*(wolf ? 38 : ice ? 2 : 19)
      const trail = new Path2D()
      trail.moveTo(x(tail), y(tail))
      for (let i=1; i<=12; i++) {
        const u = tail + (head-tail)*i/12
        trail.lineTo(x(u), y(u))
      }
      const s = size * (1-hit/.24)
      trace(trail, s, rim, core)
      trace(trail, s*.27, core, white)
      for (let i=1; i<=4; i++) {
        const u = head - (head-tail)*i/5
        mark(star, x(u), y(u)+(i%2 ? 1 : -1)*s, s*.35, white, rim)
      }
      glow(x(head), y(head), s*1.85, core)
      mark(ice ? shard : star, x(head), y(head), s, white, rim, ice ? 1.57 : p*4)
    }
    burst(meteor ? 54 : wolf ? 23 : 35, rim, core)
    if (ice && t >= 0) {
      for (let i=-2; i<=2; i++) {
        const h = (31 - Math.abs(i)*4) * Math.min(1, .35 + hit*6)
        const x = i*19, y = 45 - h + hit*5, angle = i*.26
        mark('M0-11L4-4 3 9H-3L-4-4Z', x, y, h, '#86dfffcc', rim, angle)
        mark('M0-10L0 6-3-4Z', x, y, h, white, core, angle)
      }
    }
    if (meteor && t >= 0) ring(35, 16+spread*54, 5+spread*7, '#f56622')
  } else if (cue === 'holy' || cue === 'judgment') {
    const sword = cue === 'judgment'
    const y = -54 + Math.min(0, t)*24
    const gold = '#c77715'
    glow(0, y, 33, '#ffcf36dc')
    ring(y, sword ? 36 : 25, 6, gold)
    const tip = 32 + Math.min(0, t)*(sword ? 66 : 93)
    if (t < .55) {
      ctx.save()
      ctx.globalAlpha *= Math.min(1, (.55-hit)*4)
      const beam = new Path2D()
      beam.moveTo(0, y-15)
      beam.lineTo(0, tip)
      trace(beam, (sword ? 17 : 9) * (1-hit/.55), '#ffbc24', white)
      if (sword) {
        mark('M0 11L-3 7V-5H-7L-9-9-3-7H-1V-10H1V-7H3L9-9 7-5H3V7Z', 0, tip-40, 36, '#ffdf78', gold)
        mark('M0 10L-2 6V-4H0Z', 0, tip-40, 36, white, '#ffb635')
        mark(shard, 0, tip-61, 9, '#ff7455', gold)
      }
      ctx.restore()
    }
    ring(35, 14 + spread * (sword ? 47 : 28), 8, gold)
    burst(sword ? 52 : 34, gold, '#ffe166')
  } else if (cue === 'charge') {
    const r = 7 + 32 * t*t
    const violet = '#633bca'
    ctx.translate(29,-56)
    ring(0, r, r*.42, violet)
    glow(0, 0, 27, '#8666ffc4')
    for (let i=0; i<6; i++) {
      const a = i*turn/6 + p*4
      mark(shard, Math.cos(a)*r, Math.sin(a)*r*.42, 6, '#9bfcff', violet, a)
    }
    mark(star, 0, 0, 13 - Math.abs(t)*9, white, violet, p*3)
  } else if (cue === 'ward') {
    const r = 26 + 22 * Math.min(1, p*2.4) + 2*spread
    const blue = '#1769bc'
    ctx.fillStyle = '#60e6ff20'
    ctx.fill(ring(0, r, r, blue))
    ring(32, r, 10, blue)
    const shield = 'M0-10L9-7Q10 7 0 11Q-10 7-9-7Z'
    mark(shield, 49, 8, r*.35, '#ffe57e', blue)
    mark(shield, 49, 8, r*.28, '#45bffa', white)
    mark(star, 49, 8, 8, white, blue)
    for (let i=0; i<4; i++) {
      const a = i*turn/4+p*2
      mark(star, r*Math.cos(a), r*Math.sin(a), 6, white, blue)
    }
  } else if (cue === 'buff' || cue === 'heal' || cue === 'curse') {
    const curse = cue === 'curse', heal = cue === 'heal'
    const rim = curse ? '#572090' : heal ? '#117957' : '#167286'
    const color = curse ? '#dc92ff' : heal ? '#7aff9c' : '#85fff3'
    ring(curse ? 88*p-56 : 35, 35+10*p, 9, rim)
    for (let i=0; i<6; i++) {
      const u = (p+i*.34) % 1
      const x = (i%2 ? 1 : -1)*(31+Math.sin(u*5+i)*9)
      const y = curse ? 105*u-68 : 40-105*u
      const size = Math.sin(u*Math.PI)*10
      glow(x, y, size*1.8, color)
      mark(heal ? cross : arrow, x, y, size, white, rim, curse ? Math.PI : 0)
    }
    if (curse) {
      mark('M-11 0Q0-11 11 0Q0 11-11 0Z', 0, -63+18*p, 20, color, rim)
      mark(shard, 0, -63+18*p, 8, rim, white)
    } else if (heal) {
      mark('M0 9C-20-5-6-13 0-6C6-13 20-5 0 9Z', 0, -37-25*p, 15, color, rim)
      mark(cross, 0, -37-25*p, 6, white, rim)
    }
  }
  ctx.restore()
}
