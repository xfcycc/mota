import { heroPose } from './stances'
import { actionAtlas } from '../chapter/icons'
import { clamp, melee, selfCast, type Moment } from './motion'

/** 每行依次为就绪、蓄势、命中和防御。连击交替换手，格挡后保持架盾到反击起手。 */
function keyframe(job:number,m:Moment,time:number) {
  const {beat:b,hit,start,hold,end}=m
  const wind=(time-start)/(hit-start)
  const tail=clamp((time-hit-hold)/(end-hit-hold))
  if (b.side==='foe') {
    if (selfCast(b.cue) || b.missed) return 0
    return (b.guarded && wind>.47 && (tail<.85 || m.counterNext)) || (time>=hit && tail<.32) ? 3:0
  }
  if (b.cue==='wolf') return 0
  if (tail>.74 && !m.chainNext && !m.keepShield) return 0
  if (b.cue==='heal' && job===2 || b.cue==='ward' || b.cue==='bash') return 3
  if (b.cue==='charge' || b.cue==='judgment' || b.cue==='buff') return 1
  if (m.chainNext && tail>.66) return 1
  if (b.cue==='counter' && wind<.22) return 3
  return wind<(melee(b.cue)?.75:.53)?1:2
}

/** 体态曲线负责落脚、腾空和重心，离散像素帧负责刀、杖和盾的轮廓。 */
export function drawHero(c:CanvasRenderingContext2D,atlas:HTMLImageElement,job:number,m?:Moment,now=0) {
  const {x,y,body,flash}=heroPose(job,m,now)
  const {left,top,cell}=actionAtlas
  const frame=m?keyframe(job,m,now):0
  const follow=m?.beat.side==='hero' && m.beat.cue==='pursuit' && (job===1 || job===2)
  const footX=104+Math.round(follow?0:x),footY=173+Math.round(y)
  const poseSize=frame===2 && job!==1?122:110
  const reach=frame===2?10:0
  c.save()
  c.fillStyle='#170e29a6'
  c.beginPath()
  c.ellipse(footX,173,Math.max(16,33+y*.48+body.stride*.22),5,0,0,Math.PI*2)
  c.fill()
  function sprite(cx:number,cy:number) {
    c.drawImage(atlas,left[frame],top[job],cell,cell,Math.round(cx-poseSize*.5+reach),Math.round(cy-poseSize*.94),poseSize,poseSize)
  }
  if (m && m.beat.side==='hero' && job===0 && x>35 && now<m.hit+18) {
    for (const delay of [55,28]) {
      const before=heroPose(job,m,Math.max(m.start,now-delay))
      c.globalAlpha=delay===55?.16:.33
      sprite(104+before.x,173+before.y)
    }
    c.globalAlpha=1
  }
  if (flash) c.filter='brightness('+(1+flash)+')'
  sprite(footX+body.lean*.48,footY)
  c.restore()
}
