import { eventDialogue } from '../chapter/content/dialogue'
import { actionAtlas } from '../chapter/icons'
import type { Job } from '../chapter/model'
import type { RoyalCut } from './royal'
import mapUrl from '../chapter/art/maps/f10.webp'
import royalUrl from '../chapter/art/royal.webp'
import heroesUrl from '../chapter/art/heroines.webp'
import campUrl from '../chapter/art/camp-sprites.webp'
import travelersUrl from '../chapter/art/wayfarers.webp'
import strideUrl from '../chapter/art/wayfarers-stride.webp'
import handUrl from './gauntlet.webp'

const paths={map:mapUrl,armor:royalUrl,heroes:heroesUrl,camp:campUrl,travelers:travelersUrl,stride:strideUrl,hand:handUrl}
type Art=Record<keyof typeof paths,HTMLImageElement>
type Brush=CanvasRenderingContext2D
/** 用探索地图、职业动作和小穗步行动作绘制现场，不移动存档中的人物。 */
export function loadCaseArt() {
  const art={} as Art
  for(const k of Object.keys(paths) as (keyof Art)[]) {
    const img=new Image()
    img.src=paths[k]
    art[k]=img
  }
  return art
}

/** 按每句的实际音长推移后续动作。未录音时按字幕字数留出阅读时间。 */
export function cueSheet(cut:RoyalCut,durations:number[]) {
  const lines=eventDialogue(cut==='entrance'?'f10.before':'case.'+cut)[0].lines
  const starts:number[]=[]
  let length=cut==='entrance'?0:.4
  for (const [index,line] of lines.entries()) {
    starts.push(length)
    const reading=cut==='entrance' ? index===0?2.83:2.97 : Math.max(1.75,.94+Array.from(line.words).length*.128)
    length+=Math.max(reading,(durations[index]??0)+.14)
  }
  // 最后半句说完再出手。视觉、落击声和音乐留白共用落点，字幕版仍按原来的 0.75 秒出手。
  const strikeAt=cut==='kneel' ? starts[4]+Math.max(.75,(durations[4]??0)+.12) : 0
  if (cut==='kneel') length=Math.max(length+2.24,strikeAt+3.24)
  return {lines,starts,length,strikeAt}
}

const pi=Math.PI
const ramp=(t:number,start:number,duration:number)=>Math.min(1,Math.max(0,(t-start)/duration))
const smooth=(t:number,start:number,duration:number)=>{
  const p=ramp(t,start,duration)
  return p*p*(3-2*p)
}
function flare(c:Brush,x:number,y:number,size:number,color:string,power=1) {
  if (power<=0) return
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha*=Math.min(1,power)
  const g=c.createRadialGradient(x,y,0,x,y,size)
  g.addColorStop(0,'#ffeedb');g.addColorStop(.2,color);g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)
  c.restore()
}
function beam(c:Brush,x:number,y:number,xx:number,yy:number,color:string,width:number) {
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
/** 碎铜屑在抛物线上运动，避免暂停或回看时粒子重新随机取样。 */
function shatter(c:Brush,t:number,x:number,y:number,color:string,force:number) {
  if(t<0 || t>1.32) return
  c.save()
  c.globalAlpha=1-ramp(t,.28,1.04)
  for(let i=0;i<54;i++) {
    const v=force*(.34+((i*37)%41)/41),a=i*2.4
    const xx=x+v*Math.cos(a)*t,yy=y+(v*Math.sin(a)-68)*t+174*t*t
    beam(c,xx,yy,xx-8*Math.cos(a),yy-8*Math.sin(a),i%3===0?'#fff7d1':color,1.2+i%3)
  }
  c.restore()
}
function actor(c:Brush,img:HTMLImageElement,row:number,col:number,x:number,y:number,size:number,rotation=0) {
  c.save()
  c.translate(x,y)
  c.fillStyle='#0e051cb8'
  c.beginPath();c.ellipse(0,0,size*.32,size*.07,0,0,2*pi);c.fill()
  c.rotate(rotation)
  c.drawImage(img,img.width*col/4,img.height*row/4,img.width/4,img.height/4,-size/2,-size,size,size)
  c.restore()
}
function coin(c:Brush,t:number,x:number,y:number) {
  c.save()
  c.translate(x,y);c.scale(.24+.76*Math.abs(Math.cos(t*11)),1)
  c.fillStyle='#9b5423';c.strokeStyle='#ffe690';c.lineWidth=2
  c.beginPath();c.arc(0,0,7,0,pi*2);c.fill();c.stroke()
  c.fillStyle='#ffc345';c.fillRect(-2,-4,4,8)
  c.restore()
}
function gauntlet(c:Brush,img:HTMLImageElement,t:number,release:boolean,opacity:number) {
  if(opacity<=0)return
  const w=c.canvas.width,h=c.canvas.height
  const span=Math.min(w*.96,h*1.12),tall=span*.48
  c.save();c.globalAlpha=opacity
  c.translate(w/2,h*.43)
  c.fillStyle='#0a0616cc';c.fillRect(-w,-h,2*w,2*h)
  c.rotate(-.047);c.scale(-1,1)
  c.beginPath();c.rect(-span/2,-tall/2,span,tall);c.clip()
  const width=span*(1+.07*smooth(t,0,.7))
  c.drawImage(img,0,(release?img.height/2:0)+6,img.width,img.height/2-12,-width/2,-width*.244,width,width*.488)
  c.strokeStyle='#ffd39a';c.lineWidth=4;c.strokeRect(-span/2,-tall/2,span,tall)
  c.restore()
}

/** 拔钉后教官改攻柱后的孩子。红色剑路在侦探截入时折断，真正的伤害由复战结算。 */
function intercept(c:Brush,t:number,shade:string,quiet:boolean) {
  if (t<0) return
  const start=smooth(t,0,1.14),strike=smooth(t,1.13,.32),fade=1-smooth(t,1.48,.73)
  const x=690,y=385
  c.save()
  c.translate(x,y);c.rotate(quiet?0:start*1.4)
  c.globalAlpha=fade
  c.strokeStyle='#ff4638';c.lineWidth=1.8
  c.beginPath();c.arc(0,0,36+26*(1-start),0,pi*2);c.stroke()
  for (let i=0;i<4;i++) { c.rotate(pi/2);beam(c,0,25,0,49,'#ffe9be',2) }
  c.restore()
  const cross=636
  if (fade>0) {
    c.save()
    c.globalAlpha=fade
    beam(c,502,303,x,y,'#ff5a46',1)
    for(const n of [-1,0,1]) {
      const travel=500+strike*(cross-500)
      const altitude=305+(travel-500)*.42+n*10
      const size=49*start
      beam(c,travel-size,altitude-size*.42,travel,altitude,'#ff4730',5)
      beam(c,travel-size,altitude-size*.42,travel,altitude,'#fff7ae',1.9)
    }
    c.restore()
  }
  if(t>1.37){
    const hit=smooth(t,1.37,.21)*(1-smooth(t,1.65,.76))
    flare(c,cross,361,76,shade,hit)
    if(!quiet) shatter(c,t-1.45,cross,362,shade,124)
  }
}

/** 三次退镜分别对应抛硬币挂线、识破假动作拔钉、战斗胜利后的致命一击。 */
export function paintCase(c:Brush,art:Art,cut:RoyalCut,clock:number,{starts,strikeAt}:ReturnType<typeof cueSheet>,job:Job,quiet:boolean) {
  const w=c.canvas.width,h=c.canvas.height
  const debt=cut==='shatter',trap=cut==='decree',finish=cut==='kneel'
  let t=quiet?Math.max(0,...starts.filter(v=>v<=clock))+1.35:clock
  // 减少动态效果时，末句先停在出手前，等实际落击再换到铠甲倒下的静帧。
  if (quiet && finish && clock>=starts[4]) t=clock>=strikeAt?strikeAt+1.35:starts[4]
  const toss=debt?t-starts[3]:-1
  const burn=trap?t-starts[1]:-1
  const fake=trap?t-starts[6]:-1
  const rip=trap?t-starts[9]:-1
  const kill=finish?t-strikeAt:-1
  const impact=kill>=0?kill:rip>=0?rip:burn
  const shake=quiet||impact<0?0:(1-ramp(impact,0,.46))*5
  const movement=quiet?0:Math.sin(t*3)
  const tint=['#76efff','#c494ff','#ffdd7c','#61ceff'][job]
  const angle=quiet?0:Math.sin(t*.46)*.008
  const zoom=quiet?1:1+.09*smooth(t,0,2.1)+.14*smooth(fake,0,.6)-.2*smooth(rip,0,.5)+.19*smooth(kill,-.65,.6)-.23*smooth(kill,0,.8)
  const unit=Math.min(w/448,h/544)*zoom
  // 竖屏封门时向侧柱取景，让小穗后撤和剑路都留在画内。
  const pan=(1-ramp(w/h,.78,.5))*(trap?64:42)
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.fillStyle='#0e0916';c.fillRect(0,0,w,h)
  c.translate(w*.5,h*.425);c.scale(unit,unit);c.rotate(angle)
  c.translate(-500-pan+shake*Math.sin(impact*68),-404+shake*Math.cos(impact*91))
  c.drawImage(art.map,0,0,1000,1000)
  c.fillStyle=trap?'#25102589':'#10082778';c.fillRect(0,0,1000,1000)
  // 地毯的八芒星上只有一具容器。发光的线只连接教官、假证和那枚钉。
  const lunge=trap?t-starts[11]:-1
  const block=smooth(lunge,.68,.68)
  const heroX=500+125*block,heroY=577-33*smooth(t,0,.8)-91*smooth(kill,-.32,.35)-125*block
  const bx=500,by=finish?392:365+movement*2+13*smooth(t,0,.72)
  const sx=debt?624+45*smooth(t,.4,1.15):669+36*smooth(rip,-.09,.38)-97*smooth(kill,.55,1.26)
  const sy=debt?541-109*smooth(t,.4,1.15):432+39*smooth(kill,.6,1.22)
  const tx=bx+32,ty=by-53
  const fall=smooth(kill,.02,.39)
  const active=trap?(1-smooth(burn,.1,.6)):0
  const ember=finish?1-fall:1
  c.save()
  c.globalAlpha=ember*.73;c.translate(bx,by-4);c.scale(1,.55)
  c.rotate(angle*16+.38)
  for(let i=0;i<12;i++){
    c.rotate(pi/6)
    beam(c,0,93,0,102+i%3*5,'#ffd385',2)
  }
  c.strokeStyle='#f3ac65';c.lineWidth=1.8;c.beginPath();c.arc(0,0,99,0,2*pi);c.stroke()
  c.restore()
  flare(c,bx,by-70,160,'#ff5533',(.18+.07*movement)*ember)
  c.save()
  c.globalAlpha=1-fall
  actor(c,art.armor,finish?2:1,finish?3:trap&&fake>0&&rip<0?1:trap?2:0,bx,by,finish?146:158,fall*.74)
  c.restore()
  if (finish&&kill>0) {
    c.fillStyle='#180b23ab'
    for(let i=0;i<19;i++){
      const px=bx+Math.cos(i*5)*i*2.65,py=by+Math.sin(i*9)*i*.88
      c.fillRect(px,py,7+i%7,3+i%5)
    }
  }
  const walking=debt&&t>.4&&t<1.55 || finish&&kill>.55&&kill<1.8
  actor(c,walking&&Math.floor(t*8)%2?art.stride:art.travelers,3,walking&&debt?3:1,sx,sy,73,rip>=0&&rip<.5?-.19:0)
  const ready=kill>-.36&&finish || block>.16
  const atlas=actionAtlas
  c.save();c.translate(heroX,heroY)
  c.fillStyle='#150e26ab';c.beginPath();c.ellipse(0,0,29,7,0,0,2*pi);c.fill()
  if (ready) {
    const frame=trap?block<.7?1:2:kill<-.14?1:kill<.31?2:3
    c.scale(-1,1);c.rotate(-.22)
    c.drawImage(art.heroes,atlas.left[frame],atlas.top[job],atlas.cell,atlas.cell,-65,-117,130,130)
  } else if (job===0||job===3) actor(c,art.travelers,job===0?1:2,3,0,0,102)
  else {
    const w=art.camp.width/8,h=art.camp.height/7
    c.drawImage(art.camp,3*w,job*h,w,h,-50,-100,100,100)
  }
  c.restore()
  if (debt&&toss>=0) {
    const p=ramp(toss,0,.67)
    coin(c,toss,sx+(tx-sx)*p,sy-26+(ty-sy+26)*p-88*4*p*(1-p))
    if (!quiet) shatter(c,toss-.67,tx,ty,'#efaf44',69)
  }
  if ((trap||toss>=0)&&rip<.71) {
    const q=debt?smooth(toss,0,.68):1-smooth(rip,0,.46)
    const x=sx-16+(tx-sx+16)*q,y=sy-31+(ty-sy+31)*q
    c.save()
    c.lineWidth=2.6;c.strokeStyle='#ff514c';c.shadowBlur=12;c.shadowColor='#ff0015'
    c.beginPath();c.moveTo(sx-16,sy-31)
    c.quadraticCurveTo((x+sx)/2,(y+sy)/2+(debt?44:rip<0?9:-21),x,y);c.stroke()
    c.restore()
    if(quiet||q>.08)flare(c,x,y,14,'#ff6346',.85)
    if(rip>=0)coin(c,t*.7,x,y)
  }
  if (trap) {
    intercept(c,lunge,tint,quiet)
    const x=heroX+29,y=heroY-38
    if(active>0) {
      const p=smooth(t,.55,1.2)
      c.save();c.globalAlpha=active
      beam(c,bx,by-82,x,y,'#e83b5c',3)
      flare(c,bx+(x-bx)*p,by-82+(y-by+82)*p,35,'#ff3524',.86)
      c.restore()
    }
    if(!quiet) {
      shatter(c,burn,x,y,'#ff8a38',126)
      shatter(c,rip,tx,ty,'#fc894a',175)
    }
    if(burn>=0)flare(c,x,y,62,'#ff843c',1-ramp(burn,0,.72))
  }
  if(finish&&kill>=0) {
    if(quiet)coin(c,0,590,461)
    else {
      const u=ramp(kill,.16,1.24)
      coin(c,Math.min(1.4,kill),tx+u*55,ty+(461-ty)*u-52*Math.abs(Math.sin(u*pi*2.5))*(1-u))
      if(kill<.68) {
        c.save();c.globalAlpha=1-ramp(kill,.03,.64)
        c.shadowBlur=19;c.shadowColor=tint
        beam(c,335,498,673,170,tint,16)
        beam(c,335,498,673,170,'#ffffff',4)
        flare(c,bx,by-70,186,tint,.95)
        c.restore()
      }
      shatter(c,kill,bx,by-68,tint,222)
    }
  }
  c.restore()
  // 观察手的两个极近景。第二次真松手发生在小穗喊“现在”之前。
  if (trap && fake>=0 && rip<0) {
    const drop=quiet?t-starts[8]:t-starts[9]+1.46
    gauntlet(c,art.hand,quiet?0:fake,drop>=0,quiet?1:smooth(fake,0,.23)*(1-smooth(rip,-.25,.25)))
  }
  if(!quiet && impact>=0 && impact<.32) {
    c.save();c.fillStyle='rgba(255,227,169,'+(.26*(1-impact/.32))+')';c.fillRect(0,0,w,h);c.restore()
  }
}
