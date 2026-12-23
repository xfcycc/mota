import { ref, watch, type Ref } from 'vue'
import { siteKey, type Site } from './content/tower'
import { mentorKeys } from './content/jobs'
import { residentSite, tour } from './content/outings'
import { residentPresent } from './residents'
import { useSession } from './session'
import { adjacent, empty, residentPosition, strolls } from './world'

/** 全场共用一个低频时钟。只有占格的变化进存档，表情和脚步帧仅在本屏播放。 */
export function useResidentMotion(hover:Ref<Site|undefined>,pressed:Ref<boolean>,visible:(pos:number)=>boolean) {
  const {run,scene,panel,question,conversation,scouting,walking,focus}=useSession()
  const gesture=ref('')
  const stride=ref(0)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  watch([run,scene],([g,s],_,cleanup)=>{
    const residents=s.sites.filter(o=>o.kind==='npc' && !mentorKeys.includes(siteKey(o)))
    if (s.floor===1) {
      const visitors=tour(g).map(stop=>stop.site).filter(site=>site.scene===s.key)
      residents.unshift(...visitors)
    }
    if (!residents.length) return
    let timer:number, cursor=0
    const schedule=(ms:number)=>{timer=window.setTimeout(update,ms)}
    function update() {
      const wasWalking=stride.value!==0
      stride.value=0
      gesture.value=''
      if (document.hidden || panel.value || question.value || conversation.value || walking.value || scouting.value || pressed.value || focus.value) {
        schedule(2200)
        return
      }
      if (wasWalking) {
        schedule(g.strolling?2900:13000)
        return
      }
      const returning=g.strolling
      if (reduced.matches && !returning) { schedule(12000);return }
      let who:Site, stroll=false
      if (returning) who=residentSite(g,returning)
      else {
        const choices=residents.filter(o=>visible(o.pos) && residentPresent(g,siteKey(o)) && !g.removed[o.id])
        if (!choices.length) { schedule(8000);return }
        // 每轮交换招手和散步的顺序，房间里只有两人时也能轮到双方走动。
        const index=cursor%choices.length
        stroll=(index+Math.floor(cursor/choices.length))%2===0
        who=choices[index]
        cursor++
      }
      const key=siteKey(who)
      const from=residentPosition(g,key)
      const step=(strolls[key]??0)*(returning?-1:1)
      const to=from+step
      const near=adjacent(s,g.pos,from) || hover.value?.id===who.id
      // 标记是位置提示。出发时避开它，散步途中临时标记原位也不阻止居民返回。
      const free=stroll && visible(to) && !g.marks[s.key+':'+from] && !g.marks[s.key+':'+to]
        && empty(g,s,to) && !s.at.has(to)
      if (step && !near && (returning || free) && g.pos!==to && !adjacent(s,g.pos,to)) {
        if (returning) delete g.strolling
        else g.strolling=key
        gesture.value=key
        stride.value=step
        schedule(640)
        return
      }
      if (returning) { schedule(3000);return }
      gesture.value=key
      timer=window.setTimeout(()=>{gesture.value='';schedule(8500+Math.random()*5000)},1100)
    }
    schedule(g.strolling?3000:5800+Math.random()*2600)
    cleanup(()=>{
      clearTimeout(timer)
      gesture.value=''
      stride.value=0
    })
  },{immediate:true})
  return {gesture,stride}
}
