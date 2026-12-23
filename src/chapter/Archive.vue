<script setup lang="ts">
import { computed } from 'vue'
import { useSession } from './session'
import { slotsList,readSlot } from './storage'
import { locationName,scenes } from './content/tower'
import { adventureProgress, jobs } from './content/jobs'
import Art from './Art.vue'
import { jobIcon } from './icons'
const { archiveRevision,saveGame,loadGame,restart }=useSession()
const slots=computed(()=>{
  void archiveRevision.value
  return slotsList.map(key=>{
    const v=readSlot(key)
    return {key,fail:v==='invalid',data:v&&v!=='invalid'?v.run:null,
      time:v && v!=='invalid'?new Date(v.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''}
  })
})
const classic=location.protocol!=='file:'
</script>
<template>
  <p class="subtle">换层更新自动档，刷新继续当前进度。读档会一并恢复生命、商店、遗物和敌人词条。存档仅在本浏览器、本地址保存。</p>
  <section v-for="slot in slots" :key="slot.key" class="entry saveSlot">
    <div class="itemLine">
      <Art :kind="slot.data?jobIcon(slot.data.job):'journal'"/>
      <div>
        <small>{{ slot.key==='floor'?'楼层自动档':'手动档位 '+slot.key }}　{{slot.time}}</small>
        <template v-if="slot.data">
          <h3>{{ locationName(scenes[slot.data.scene]) }}</h3>
          <p>{{ slot.data.name }} · {{ slot.data.job===null?'未拜师':jobs[slot.data.job].title+' '+adventureProgress(slot.data.experience).level+' 级　生命 '+slot.data.hp }}</p>
          <small v-if="slot.data.battle">战斗中</small><small v-else-if="slot.data.victory">余烬之王</small>
        </template>
        <b v-else>{{ slot.fail?'无法读取':'空档位' }}</b>
      </div>
      <div class="saveActions">
        <button v-if="slot.data" class="primary small" @click="loadGame(slot.key)">读取</button>
        <button v-if="slot.key!=='floor'" class="btn small" @click="saveGame(slot.key)">{{ slot.data||slot.fail?'覆盖':'保存' }}</button>
      </div>
    </div>
  </section>
  <div class="between">
    <button class="btn" @click="restart">重新开始</button>
    <a v-if="classic" class="textButton" href="?classic=1" target="_blank" rel="noopener">旧三层与旧档 ↗</a>
  </div>
</template>
