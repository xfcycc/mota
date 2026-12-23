<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const canvas = ref<HTMLCanvasElement>()

// 用整像素横线堆出曲面，缩放窗口时保持塔楼、树冠和云朵的比例。
function paint() {
  const scene = canvas.value!
  const ctx = scene.getContext('2d')!
  const w = scene.width = Math.round(320 * scene.clientWidth / scene.clientHeight)
  scene.height = 320
  const edge = Math.max(29, Math.round(w * .09))
  const sky = ctx.createLinearGradient(0, 0, 0, 260)
  sky.addColorStop(0, '#61bcf8')
  sky.addColorStop(.51, '#a6eaff')
  sky.addColorStop(1, '#fff9df')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, 320)

  function block(x:number, y:number, width:number, height:number, color:string) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), width, height)
  }
  function oval(x:number, y:number, rx:number, ry:number, color:string) {
    for (let i = -ry; i <= ry; i++) {
      const span = Math.round(rx * Math.sqrt(1 - (i / (ry + .35)) ** 2))
      block(x - span, y + i, 2 * span + 1, 1, color)
    }
  }
  function cloud(x:number, y:number, size:number) {
    const tufts = [[-3,.4],[-2.3,.8],[-1.6,.7],[-.5,1.5],[1.2,1.05],[2,.57],[2.7,.38]]
    for (const [i, color] of ['#c6ecff','#e5f7ff','#fffef3'].entries()) {
      for (const [dx, scale] of tufts) {
        const r = Math.round(size * scale)
        oval(x + dx * size + i, y - r * .52 - i * size * (.32 + .1 * Math.sin(dx*5)), r, Math.round(r * .77), color)
      }
      block(x - 4 * size, y + 1 - i * size * .16, 8 * size, 1, color)
    }
    block(x + 3 * size, y - 4, 2 * size, 1, '#fffef3')
    block(x - 5 * size, y - 2, size - 1, 1, '#fffef3')
  }

  cloud(-4, 52, 11)
  cloud(edge + 51, 37, 7)
  cloud(w - 110, 53, 5)
  cloud(w - 5, 70, 16)
  cloud(edge + 62, 118, 15)
  cloud(-9, 172, 23)
  cloud(w - edge - 52, 185, 19)
  cloud(w + 10, 148, 12)
  for (const [x,y] of [[edge+35,65],[edge+44,61],[w-edge,115],[w-edge-9,109],[w-edge+9,111]]) {
    block(x-3,y,2,1,'#498bbe')
    block(x-1,y+1,2,1,'#498bbe')
    block(x+1,y,2,1,'#498bbe')
  }
  for (const [i, color] of ['#b6e4ec','#9fdae4','#84cbd3'].entries()) {
    for (let x = 0; x < w; x++) {
      const u = x * .042 + i * 13
      const y = 207 + i * 20 + 13 * Math.sin(u) + 7 * Math.sin(3 * u) + 2 * Math.sin(11 * u)
      block(x,y,1,120,color)
    }
    for (let x = -60; x < w + 40; x += 54) cloud(x + i * 27, 232 + i * 22 + 7 * Math.cos(x), 10)
  }

  // 外露的岩柱、垂藤和瀑布分别落在草坪后、中、前三层。
  function island(x:number, y:number, radius:number, stream:number) {
    for (let dx = -radius; dx < radius; dx += 6) {
      const height = Math.round(11 + (radius - Math.abs(dx)) * .76 + 4 * Math.sin(dx * 5))
      const dark = dx > 0
      block(x+dx,y,7,height-3,dark ? '#697baf' : '#928da7')
      block(x+dx+1,y,4,height,dark ? '#8096bc' : '#bcacaa')
      block(x+dx,y+3,3,height-8,dark ? '#95abc1' : '#ebcead')
      block(x+dx+1,y,3,7+dx%5,'#4e987c')
      block(x+dx,y,2,11+dx%7,'#6bb568')
    }
    oval(x,y,radius+3,5,'#408e79')
    oval(x,y-2,radius+3,5,'#83ca54')
    oval(x,y-4,radius+1,4,'#c2e866')
    if (!stream) return
    for (let i = 0; i < 7; i++) {
      const len = 58 + (i * 11 % 19)
      const color = ['#3cb4e0','#8ff4ff','#fff','#6ceaff','#4bceee','#76e6ff','#e1ffff'][i]
      block(x+stream+i,y-3,1,len,color)
      block(x+stream+i,y+len+1,1,3,'#fff')
      block(x+stream+i,y+8+i*4,1,8,'#fff')
    }
    oval(x+stream+3,y-4,6,1,'#baffff')
    for (const j of [-5,-2,9,12]) block(x+stream+j,y+39+j*2,1,2,'#fff')
    cloud(x+stream+6,y+79,7)
  }
  function tree(x:number, y:number, r:number) {
    block(x-1,y-r*2,3,r*2,'#916a60')
    oval(x,y-r-4,r,r+1,'#308b77')
    oval(x-1,y-r-6,r-1,r,'#67b956')
    oval(x-2,y-r-8,r-2,r-2,'#b2df57')
    block(x-3,y-r-6,2,1,'#ecf883')
  }
  function tower(x:number, base:number, height:number, r:number, flag=false) {
    const y = base-height
    block(x-r,y,2*r+1,height,'#697ea3')
    block(x-r+1,y,2*r-1,height-1,'#acbcd0')
    block(x-r+1,y,Math.round(1.2*r),height-2,'#fff1cc')
    block(x-r+1,y,2,height-2,'#fffdf1')
    for (let v = y+5; v < base-4; v+=10) {
      block(x-2,v,2,5,'#53688e')
      block(x-1,v-1,1,1,'#53688e')
      block(x+2,v+4,2,1,'#d6deea')
      block(x-r+2,v+5,2,1,'#e6caad')
    }
    block(x-r-1,y+1,2*r+3,2,'#7f87ae')
    block(x-r-2,y-1,2*r+5,2,'#3c5b90')
    for (let i = 0; i < 2*r+5; i++) {
      const half = Math.floor(i*.46)
      block(x-half,y-2*r-6+i,half*2+1,1,'#3358a2')
      block(x-half,y-2*r-6+i,half+1,1,'#498ad6')
      if (i%5 !== 0) block(x-half+1,y-2*r-6+i,1,1,'#86dcf9')
    }
    if (flag) {
      const tip = y-2*r-6
      block(x,tip-10,1,11,'#976d57')
      block(x+1,tip-9,6,5,'#dd4751')
      block(x+1,tip-9,6,2,'#ff8170')
      block(x+7,tip-8,4,4,'#fc5c55')
      block(x+11,tip-7,2,2,'#ffb653')
      block(x-1,tip-11,3,2,'#ffcf55')
    }
  }

  const left = edge, right = w-edge
  island(left,137,36,-16)
  tree(left-20,131,8)
  tree(left+18,131,9)
  tower(left-10,127,27,5)
  tower(left+3,129,42,7,true)
  tower(left+15,128,22,5)
  block(left-16,114,31,15,'#9dacc7')
  block(left-15,116,21,12,'#ffecc6')
  for (let i = -14; i < 14; i+=4) block(left+i,112,3,4,'#fff9db')
  oval(left,123,4,5,'#b69894')
  oval(left,124,3,5,'#56638b')
  block(left-3,124,7,6,'#56638b')
  tower(left-13,131,13,4)
  tower(left+12,131,12,4)
  tree(left+25,134,6)
  tree(left-28,134,5)

  island(right-20,87,12,0)
  tree(right-24,83,4)
  tree(right-16,84,5)
  island(right,192,32,10)
  tree(right+18,186,9)
  tree(right+25,189,6)
  tree(right-20,188,7)
  // 红瓦风车，四片帆沿同一根轴每次转过四分之一圈。
  const mill = right-4
  block(mill-9,165,19,22,'#a17a6b')
  block(mill-8,166,13,20,'#fff1cb')
  block(mill+5,166,4,20,'#eab58b')
  block(mill-2,179,5,8,'#865f58')
  for (let i = 0; i <= 12; i++) {
    block(mill-i,154+i,2*i+1,1,'#bc464c')
    block(mill-i,154+i,i+1,1,'#ff7852')
  }
  for (let n = 0; n < 4; n++) {
    for (let i = 0; i < 24; i++) {
      const offset = Math.floor(i*.47)
      const span = i < 7 ? 1 : 6
      for (let j = 0; j < span; j++) {
        const x = [i,offset-j,-i,j-offset][n], y = [j-offset,i,offset-j,-i][n]
        block(mill+x,162+y,1,1,j===0 ? '#865d52' : j===5 || i%5===3 ? '#e9ad63' : '#fff9d6')
      }
    }
  }
  oval(mill,162,3,3,'#85574e')
  oval(mill-1,161,1,1,'#ffcc5f')
  tree(mill-12,189,4)

  // 近景只占两侧，花簇的位置固定，切换画风时不会跳动。
  for (let side = 0; side < 2; side++) {
    ctx.save()
    if (side) { ctx.translate(w,0); ctx.scale(-1,1) }
    block(0,279,Math.ceil(w/2),41,'#4faa68')
    for (let x = 0; x < w/2+18; x+=13) tree(x,286+Math.round(6*Math.sin(x)),16-x%7)
    for (let x = 0; x <= w/2; x++) {
      const y = Math.round(278+Math.min(25,.24*x)+5*Math.sin(x*.045+side))
      block(x,y,1,64,'#ceec62')
      block(x,y+5+x%3+Math.sin(x*.41),1,60,'#90d450')
      block(x,y+15+x%4+3*Math.cos(x*.24),1,48,'#62b95b')
      if (x%6===1) block(x,y+24+x%11,2,1,'#96d749')
      if (x%5===0) block(x,y-2,1,3,'#d9f783')
      if (x%17===4 || x%31===8) {
        const top = y-3+Math.round(11+11*Math.cos(x+side))
        block(x,top,1,6,'#329065')
        block(x-2,top+3,2,1,'#329065')
        const petals = x%3===0 ? '#ffe858' : '#fffef2'
        block(x-2,top-1,5,3,petals)
        block(x-1,top-2,3,5,petals)
        block(x,top,1,1,'#ff992a')
      }
    }
    ctx.restore()
  }
}

onMounted(() => {
  paint()
  window.addEventListener('resize',paint)
})
onUnmounted(() => window.removeEventListener('resize',paint))
</script>
<template><canvas ref="canvas" class="landscape" aria-hidden="true" style="image-rendering:pixelated"/></template>
