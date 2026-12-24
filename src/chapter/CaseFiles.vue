<script setup lang="ts">
import { computed } from 'vue'
import { useSession } from './session'
import { availableCases, caseEvents, caseSteps, caseLocation, clueSummary, cases } from './content/cases'
import { courses } from './content/lessons'
import { whereabouts } from './content/outings'
import Art from './Art.vue'

const {run,followCase}=useSession()
const files=computed(()=>{
  const g=run.value
  return availableCases(g).map(c=>{
    const steps=caseSteps(g,c)
    const phase=steps[0].part
    const clues=caseEvents.filter(k=>g.storyLog.includes(c.id+'.'+k)).map(k=>clueSummary(c,k))
    const lesson=courses[g.job!].find(item=>g.flags[c.id+'.end.'+item.id])
    const status=phase==='open'?'偶遇':phase==='ask'?'推理':phase==='end'?'验证':phase==='visit'?'已结案':'物证 '+clues.length+'/3'
    return {c,steps,clues,lesson,status,phase}
  })
})
</script>
<template>
  <section v-if="files.length" class="caseFiles">
    <div class="between"><h3>十界奇案</h3><small>已结 {{ files.filter(f=>f.lesson).length }} / {{ cases.length }}</small></div>
    <details v-for="{c,steps,status,phase,clues,lesson} in files" :key="c.id" class="dossier">
      <summary>
        <Art :kind="c.icon"/>
        <span><small>{{ c.world }}　{{ run.storyLog.includes('file5.visit') && c.id==='file5'?'韩立':c.guest }}</small><b>{{ c.title }}</b></span>
        <em :class="{solved:lesson}">{{ status }}</em>
      </summary>
      <div class="fileBody">
        <small v-if="phase==='open'">结案后获得一本本职业教材，交给师父学招。</small>
        <p v-for="text in clues" :key="text">{{ text }}</p>
        <p v-if="lesson && lesson.skill" class="reward withIcon"><Art :kind="lesson.icon"/>{{ lesson.name }} · {{ run.learned[lesson.skill]?'已'+lesson.reward:lesson.reward+'，'+whereabouts(run,run.job!) }}</p>
        <button v-for="t in steps" :key="t.site" class="btn" @click="followCase(t.site)">
          <span>{{ t.label }}<small>{{ caseLocation(t.site) }}</small></span>
          <span>{{ phase==='visit'?'回访':'前往' }} ›</span>
        </button>
      </div>
    </details>
  </section>
</template>
<style scoped>
.caseFiles { margin:12px 0;border-top:1px solid #b9936666;padding-top:10px }
.dossier { margin-top:6px;border:1px solid #a187654f;border-radius:6px;overflow:hidden;background:#140f222e }
summary { display:flex;align-items:center;gap:10px;padding:7px 10px;cursor:pointer }
summary::-webkit-details-marker { display:none }
summary:hover,details[open] summary { background:#d698431c }
summary b,small { display:block }
summary .art { width:48px;border-radius:4px;box-shadow:0 0 0 1px #eac086aa;overflow:hidden }
em { margin-left:auto;font-size:12px;font-style:normal;color:var(--clay);white-space:nowrap }
em.solved { color:#54ad95 }
.fileBody { padding:0 10px 9px }
.fileBody p { font-size:13px;padding:4px 8px;border-left:2px solid #c69155;margin:6px 0 }
.fileBody button { width:100%;justify-content:space-between;text-align:left;margin-top:5px }
</style>
