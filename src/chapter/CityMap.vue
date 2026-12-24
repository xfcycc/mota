<script setup lang="ts">
import { computed, ref } from 'vue'
import { cityDoors, cityFacade, cityHeight, cityWidth } from './content/city'
import { sites, siteKey, type Site } from './content/tower'
import { mentorKeys } from './content/jobs'
import { tour } from './content/outings'
import { useSession } from './session'
import { empty, hidden, residentPosition, siteHere } from './world'
import { mapTitle, shortName } from './residents'
import Art from './Art.vue'
import city from './art/maps/f1.webp'

const props=defineProps<{camera:{x:number;y:number;n:number};objective?:Site}>()
const {run,scene,clearMotion,select,walking}=useSession()
const dialog=ref<HTMLDialogElement>()
const labels=ref(true)
const frame=computed(()=>({
  left:props.camera.x/cityWidth*100+'%',top:props.camera.y/cityHeight*100+'%',
  width:props.camera.n/cityWidth*100+'%',height:props.camera.n/cityHeight*100+'%',
}))
function position(p:number) {
  return {left:(p%cityWidth+.5)/cityWidth*100+'%',top:(Math.floor(p/cityWidth)+.5)/cityHeight*100+'%'}
}
const doors=computed(()=>Object.keys(cityDoors).map(code=>sites['f1.'+code]).filter(o=>!hidden(run.value,o)))
const guides=computed(()=>{
  const list=tour(run.value).filter(t=>t.site.scene==='f1').map(t=>t.site)
  for(const code of ['C','A','Q','M','w','t','l','d','e','y'])list.push(sites['f1.'+code])
  return list.filter(o=>o.id!==props.objective?.id)
})
function choose(pos:number) {
  dialog.value?.close()
  select(pos)
}
function visit(o:Site) { choose(residentPosition(run.value,siteKey(o))) }
function show(){
  if(walking.value)clearMotion()
  dialog.value?.showModal()
}
// 全景只下达行走指令。建筑、门锁、剧情和飞行仍由正式游戏处理。
function point(e:MouseEvent) {
  const rect=(e.currentTarget as HTMLElement).getBoundingClientRect()
  const col=Math.floor((e.clientX-rect.left)/rect.width*cityWidth)
  const row=Math.floor((e.clientY-rect.top)/rect.height*cityHeight)
  const pos=col+row*cityWidth
  const code=cityFacade(pos)
  if(scene.value.tiles[pos]==='#' && code && !hidden(run.value,sites['f1.'+code]))return visit(sites['f1.'+code])
  if(empty(run.value,scene.value,pos)||siteHere(run.value,scene.value,pos))choose(pos)
}
</script>

<template>
  <button class="townMini" aria-label="魔王城全景" title="打开全景，点选目的地" @click="show">
    <img :src="city" alt=""><i :style="frame"></i><b class="pin" :style="position(run.pos)"></b>
    <span>全景</span>
  </button>
  <dialog ref="dialog" class="townAtlas" aria-label="魔王城全景" @click.self="dialog?.close()">
    <section>
      <div class="between">
        <h2>魔王城</h2>
        <button class="btn small" @click="labels=!labels">{{ labels?'隐藏地名':'显示地名' }}</button>
        <button class="btn small" @click="dialog?.close()">返回</button>
      </div>
      <div class="panorama" @click="point">
        <img :src="city" alt="魔王城两岸" draggable="false">
        <button v-for="o in doors" :key="o.id" class="atlasDoor" :class="{quiet:!labels,important:objective?.id===o.id}" :style="position(o.pos)"
          :aria-label="o.title" @click.stop="visit(o)">
          <span>{{o.title}}</span><small>{{o.code==='U'?'北门':o.code==='H'?'八号':o.tag}}</small>
        </button>
        <b class="pin" :style="position(run.pos)"></b>
        <i v-if="objective && objective.kind!=='building' && objective.kind!=='stairs'" class="goalStar" :style="position(residentPosition(run,siteKey(objective)))">✦</i>
      </div>
      <div class="destinations">
        <button v-if="objective" class="primary" @click="visit(objective)">前往 · {{ mapTitle(run,objective) }}</button>
        <button v-for="o in guides" :key="o.id" class="btn" @click="visit(o)">
          <Art v-if="mentorKeys.includes(siteKey(o))" :kind="'tutor'+mentorKeys.indexOf(siteKey(o))"/>
          {{shortName(run,o)}}
        </button>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
.townMini,.panorama { display:block;position:relative;isolation:isolate;border:2px solid #edc680;background:#281b1f;border-radius:6px;box-shadow:0 2px 6px #20152888 }
.townMini { position:absolute;bottom:8px;right:8px;width:25%;z-index:10;overflow:hidden }
img { display:block;width:100%;pointer-events:none }
.townMini i { position:absolute;outline:1px solid #ffe4aa;box-shadow:0 0 0 200px #140e2566 }
.pin { pointer-events:none;position:absolute;width:10px;aspect-ratio:1;translate:-50% -50%;rotate:45deg;border:1.5px solid #6b210c;background:#fff49d;box-shadow:0 0 0 1px #ffbf53,0 0 7px 2px #451826 }
.townMini .pin { width:6px }
.townMini span { position:absolute;right:0;bottom:0;background:#21152bcf;color:#ffe998;font-size:10px;padding:1px 4px;border-radius:5px 0 0 }
.townAtlas { color:var(--ink);border:0;background:transparent;width:min(1220px,96vw,170dvh);padding:0;max-height:94dvh;overflow:auto;margin:auto }
.townAtlas::backdrop { background:#060c1dda }
.townAtlas section { border-radius:10px;background:#171e30;padding:14px;box-shadow:var(--frame) }
h2 { flex:1 }
.between { gap:8px;margin:0 4px 12px }
.panorama { cursor:crosshair }
.atlasDoor { position:absolute;translate:-50% -105%;white-space:nowrap;background:#231829ed;border:1px solid #f2cc76;
  border-radius:6px;box-shadow:0 2px 4px #1b0d21;color:#fff0bf;font-size:clamp(10px,1.23vw,16px);padding:4px 8px }
.atlasDoor:hover { color:white;background:#a03a20 }
.atlasDoor.important { background:#8f3b1b;border-color:#ffdf75;box-shadow:0 0 6px #ffbe32 }
.atlasDoor small { display:none;color:inherit;font-size:inherit }
.atlasDoor.quiet { opacity:0 }
.goalStar { position:absolute;translate:-50% -50%;font-size:26px;pointer-events:none;font-style:normal;color:#fff87b;text-shadow:0 1px 3px #511a04,0 0 3px #511a04 }
.destinations { display:flex;justify-content:center;flex-wrap:wrap;margin-top:13px;gap:6px }
.destinations button { min-height:32px;padding:4px 9px;font-size:13px }
@media(max-width:760px){
  .townAtlas section { padding:10px }
  .atlasDoor { font-size:10px;padding:2px 4px;translate:-50% -84% }
  .atlasDoor span { display:none }
  .atlasDoor small { display:block }
  .goalStar { font-size:17px }
  .destinations button { font-size:12px;padding:3px 7px }
  .townMini { width:28% }
}
</style>
