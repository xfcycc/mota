<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSession } from './session'
import { relicChoices, relics, type RelicId } from './relics'
import Art from './Art.vue'
import { jobIcon, mentorIcon } from './icons'
import VoiceReplay from './VoiceReplay.vue'

const { run,job,chooseRelic,voice }=useSession()
const offers=computed(()=>relicChoices(run.value))
const picked=ref<RelicId>()
const gift=computed(()=>({speaker:job.value.mentor,words:job.value.gift}))
</script>

<template>
  <div class="origin">
    <b>{{ run.relics.length ? run.relics.length*10+'F · 新的遗物' : job.mentor+' · 拜师礼' }}</b>
    <small>自动生效 · 本局保留</small>
  </div>
  <p v-if="!run.relics.length" class="giftLine">
    <template v-if="voice.current.value?.speaker==='你'"><Art :kind="jobIcon(run.job)"/>{{ job.answer }}</template>
    <template v-else><Art :kind="mentorIcon(run.job!)"/>{{ voice.caption(gift) }}<VoiceReplay :line="gift"/></template>
  </p>
  <div class="relics">
    <button v-for="id in offers" :key="id" :data-grade="relics[id].grade" :aria-pressed="picked===id" @click="picked=id">
      <span class="portrait"><Art :kind="relics[id].icon"/><span class="grade">{{ relics[id].grade }}</span></span>
      <span class="caption">
        <small>{{ relics[id].job===undefined?'通用':job.title+'专属' }} · {{ relics[id].style }}</small>
        <strong>{{ relics[id].name }}</strong>
        <span>{{ relics[id].effect }}</span>
      </span>
      <i v-if="picked===id" aria-hidden="true">✓</i>
    </button>
  </div>
  <div class="actions stickyActions">
    <small>{{ run.relics.length?'已持有 · '+run.relics.map(id=>relics[id].name).join('、'):'每 10 层再选一件' }}</small>
    <button class="primary" :disabled="!picked" @click="picked && chooseRelic(picked)">
      {{ picked?'收下「'+relics[picked].name+'」':'选择一件遗物' }}
    </button>
  </div>
</template>

<style scoped>
.origin,.giftLine { display:flex;align-items:center;gap:10px }
.origin { justify-content:space-between;color:var(--deep);margin:2px 0 12px }
.giftLine { font-size:14px;padding:2px 12px 2px 6px;background:#11182791;border-left:2px solid var(--brass);margin:0 0 16px }
.giftLine .art { width:52px }
.relics { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px }
.relics button {
  --shade:#482865;--glow:#d4a2fa;position:relative;display:flex;flex-direction:column;align-items:stretch;
  padding:6px 6px 16px;gap:13px;border:1px solid var(--glow);border-radius:5px;background:linear-gradient(180deg,var(--shade),#1e283f 69%);
  box-shadow:inset 0 0 0 3px #11182b,0 4px 0 #0a0e1b;text-align:left;color:var(--ink);min-width:0;
  transition:transform .18s ease,border-color .18s
}
.relics button[data-grade="普通"] { --shade:#204443;--glow:#94d8b6 }
.relics button[data-grade="稀有"] { --shade:#1b406b;--glow:#82d2ff }
.grade { position:absolute;left:6px;bottom:6px;font-size:12px;font-weight:700;border:1px solid var(--glow);color:var(--glow);background:#101629ee;padding:2px 7px;border-radius:3px;letter-spacing:1px }
.relics button[aria-pressed=true] { border-color:#ffea95;box-shadow:inset 0 0 0 2px #93602e,0 0 0 2px #ffe38c,0 6px 14px #170d23c7 }
.relics i { position:absolute;top:9px;right:9px;background:#ffd670;border:2px solid #fff2c4;color:#362213;border-radius:50%;width:25px;line-height:21px;text-align:center;font-weight:900;font-style:normal }
.portrait { position:relative;display:grid;place-items:center;isolation:isolate;aspect-ratio:1.39;overflow:hidden;border-radius:3px;
  background:radial-gradient(circle,var(--glow),transparent 55%),repeating-conic-gradient(#ffffff09 0deg 9deg,transparent 9deg 20deg),var(--shade) }
.portrait:before,.portrait:after { content:'';position:absolute;height:76%;aspect-ratio:1;border:1px solid #fff4b870;border-radius:50%;z-index:-1 }
.portrait:after { height:59%;border-radius:3px;rotate:45deg;box-shadow:0 0 12px #ffeac755 }
.portrait .art { width:51%;filter:drop-shadow(0 5px 2px #220c2675);transition:translate .18s }
.relics button[aria-pressed=true] .art { translate:0 -5% }
.caption { display:grid;gap:6px;padding:0 8px;font-size:14px;line-height:1.6;font-weight:500 }
.caption small { color:var(--glow);font-size:13px;font-weight:700 }
.caption strong { font-size:19px;line-height:1.3;color:#fff2cf }
.actions small { flex:1;min-width:115px }
@media (hover:hover) {
  .relics button:hover { transform:translateY(-3px);border-color:#ffe8a8 }
}
@media(max-width:650px) {
  .relics { grid-template-columns:1fr;gap:10px }
  .relics button { display:grid;grid-template-columns:min(21vw,98px) 1fr;align-items:center;gap:9px;padding:9px }
  .portrait { aspect-ratio:.86 }
  .portrait .art { width:72%;margin-bottom:12px }
  .grade { left:50%;bottom:1px;transform:translateX(-50%);font-size:10px;padding:0 4px;white-space:nowrap }
  .caption { padding:0;gap:2px;font-size:13px;line-height:1.5 }
  .caption small { font-size:12px }
  .caption strong { font-size:16px }
  .origin,small,.giftLine { font-size:12px }
  .giftLine { margin-bottom:10px }
  .giftLine .art { width:41px }
  .relics i { top:4px;right:4px;width:19px;line-height:15px }
}
</style>
