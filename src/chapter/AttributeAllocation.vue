<script setup lang="ts">
import { computed, ref } from 'vue'
import { attributeKeys } from './model'
import { assignAttributes, attributePoints, attributes, pointValue } from './inventory'
import { statNames } from './content/items'
import { useSession } from './session'
import Art from './Art.vue'

const { run, stats, freePoints, commit }=useSession()
const icons={max:'heart',atk:'sword',mag:'staff',def:'shield'}
const draft=ref({...run.value.allocation})
const preview=computed(()=>({...run.value,allocation:draft.value}))
const remaining=computed(()=>attributePoints(preview.value))
const after=computed(()=>attributes(preview.value))

function apply() {
  const result=assignAttributes(run.value,draft.value)
  if (result) commit(result,'book')
}
</script>

<template>
  <section class="entry allocation">
    <div class="between">
      <h3>自由属性点</h3>
      <b>剩余 {{ remaining }} / {{ freePoints }}</b>
    </div>
    <div class="choices">
      <div v-for="key in attributeKeys" :key="key" class="between choice">
        <Art :kind="icons[key]"/>
        <div class="values">
          <b>{{ statNames[key] }} +{{ pointValue[key] }}</b>
          <small>{{ stats[key] }}<strong v-if="draft[key]!==run.allocation[key]"> → {{ after[key] }}</strong></small>
        </div>
        <button class="btn" :aria-label="'减少'+statNames[key]" :disabled="draft[key]===run.allocation[key]" @click="draft[key]--">−</button>
        <b>{{ draft[key]-run.allocation[key] }}</b>
        <button class="btn" :aria-label="'增加'+statNames[key]" :disabled="!remaining" @click="draft[key]++">＋</button>
      </div>
    </div>
    <div class="between">
      <small>确认后永久生效，未用点数可保留。</small>
      <button class="primary small" :disabled="remaining===freePoints" @click="apply">确认加点</button>
    </div>
  </section>
</template>

<style scoped>
.allocation { background:linear-gradient(110deg,#254345,#1f2d44);border-color:#487c73 }
.allocation h3,.allocation strong,.allocation>.between>b { color:var(--jade) }
.choices { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:7px;margin:10px 0 }
.choice { background:var(--white);border:1px solid var(--line);border-radius:4px;padding:7px 9px;font-size:14px }
.choice .art { width:28px }
.choice .values { flex:1 }
.choice .btn { min-height:36px;width:36px;padding:0;font-size:19px }
.entry small { margin:0;font-size:12px }
</style>
