<script setup lang="ts">
import Art from './Art.vue'
import { affixes, isPowerful, type AffixId } from './affixes'

defineProps<{ ids:AffixId[]; compact?:boolean; triggers?:Record<string,number> }>()
</script>

<template>
  <span v-if="ids.length" class="traits" :class="{ compact }">
    <span v-for="id in ids" :key="id" class="trait" :class="{ powerful:isPowerful(id) }" :title="affixes[id].effect">
      <span class="traitName">
        <Art :kind="affixes[id].icon"/>
        <b>{{ affixes[id].name }}</b>
        <b v-if="triggers?.[affixes[id].name]" class="trigger" :key="triggers[affixes[id].name]">×{{triggers[affixes[id].name]}}</b>
        <span v-if="isPowerful(id)" class="strength">{{ compact?'★':'强力' }}</span>
      </span>
      <span v-if="!compact" class="description">{{ affixes[id].effect }}</span>
    </span>
  </span>
</template>

<style scoped>
.traits{display:grid;gap:6px;margin:10px 0}
.trait{display:grid;grid-template-columns:9.6em 1fr;align-items:center;gap:8px;padding:7px 9px;border:1px solid var(--line);border-radius:5px;background:#141e32;color:#b3d9ff;font-size:13px;line-height:1.5}
.traitName{display:inline-flex;align-items:center;gap:5px}
.trait .art{width:25px}
.description{color:var(--ink)}
.powerful{border-color:#b37e40;color:#ffda89;background:linear-gradient(105deg,#533729,#252339)}
.strength{color:#ffdb80;font-size:11px;font-weight:800}
.trigger{color:#fff2b6;font-variant-numeric:tabular-nums;animation:traitGlow .42s ease-out}
@keyframes traitGlow { from{color:white;text-shadow:0 0 8px #ffd253;transform:scale(1.25)} }
.compact{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
.compact .trait{display:inline-flex;padding:2px 6px;font-size:12px;line-height:1.3}
.compact .traitName{gap:3px}
.compact .art{width:19px}
@media(max-width:530px){
  .trait{grid-template-columns:1fr;gap:2px}
  .trait .art{width:20px}
}
</style>
