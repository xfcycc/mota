<script setup lang="ts">
import Art from '../chapter/Art.vue'
import { jobIcon } from '../chapter/icons'
import { throneThresholds,phases } from '../chapter/content/enemies'
import { computed } from 'vue'

const props=defineProps<{
  hero:string;foe:string;job:number;enemy:string
  hp:number;max:number;opponent:number;foeMax:number
  shield:number;armor:number;charging?:boolean;incoming?:boolean;royalPhase?:number;concealFoe?:boolean
}>()
const actors=computed(()=>[
  {name:props.hero,art:jobIcon(props.job),hp:props.hp,max:props.max,shield:props.shield,cast:props.charging},
  {name:props.foe,art:props.enemy,hp:props.opponent,max:props.foeMax,shield:props.armor,cast:props.incoming},
])
</script>

<template>
  <div class="duel">
    <div v-for="(a,i) in actors" :key="i" class="fighter" :class="{opponent:i,lost:a.hp<=0}">
      <Art class="portrait" :kind="a.art"/>
      <div class="info">
        <div class="caption">
          <strong>{{ a.name }}</strong>
          <small v-if="a.cast" class="charging">蓄力</small>
        </div>
        <div class="gauge" role="meter" :aria-label="a.name+'生命'" :aria-valuenow="i && concealFoe?Math.round(a.hp/a.max*100):a.hp" :aria-valuemax="i && concealFoe?100:a.max" aria-valuemin="0">
          <i :style="{width:Math.min(100,Math.max(0,a.hp/a.max*100))+'%'}"></i>
          <template v-if="i && royalPhase!==undefined">
            <span v-for="(threshold,n) in throneThresholds" :key="threshold" class="phaseMark"
              :class="{passed:n<royalPhase}" :style="{right:threshold*100+'%'}"
              :title="phases[n+1]+' · '+Math.floor(threshold*a.max)"/>
          </template>
        </div>
        <div v-if="!i || !concealFoe" class="numeric">
          <b>{{ Math.max(0,a.hp) }} <span>/ {{ a.max }}</span></b>
          <small v-if="a.shield>0">盾 {{ a.shield }}</small>
        </div>
      </div>
    </div>
    <Art class="versus" kind="blades"/>
  </div>
</template>

<style scoped>
.duel { display:grid;position:relative;grid-template-columns:1fr 1fr;gap:10%;margin:0 0 10px;align-items:center }
.fighter { display:flex;align-items:center;gap:10px;min-width:0 }
.portrait { width:54px;border:1px solid #798fb1;box-shadow:0 0 0 2px #111827,inset 0 0 0 2px #141826;border-radius:4px;background:linear-gradient(#214059,#27605a) }
.opponent .portrait { background:linear-gradient(#403249,#7d3841) }
.info { flex:1;min-width:0 }
.fighter.opponent,.opponent :is(.caption,.numeric) { flex-direction:row-reverse }
.caption,.numeric { display:flex;align-items:center;justify-content:space-between;gap:4px;line-height:1.32 }
.caption strong { font-size:16px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#fff2d4 }
.numeric b { font-size:14px;font-variant-numeric:tabular-nums;color:white }
.numeric span { color:#aebedb;font-weight:600 }
.numeric small { font-size:12px;font-weight:bold;color:#93eaff }
.charging { color:#fdd071;font-size:12px;flex:none;font-weight:750 }
.gauge { height:12px;background:#0b1124;border:2px solid #0e1525;box-shadow:0 1px #62728a;border-radius:2px;overflow:hidden;margin:3px 0 5px }
.gauge i { height:100%;display:block;background:linear-gradient(#91ffda 0 25%,#37d49c 25% 63%,#1aa178 63%);transition:width .12s ease-out }
.opponent .gauge i { margin-left:auto;background:linear-gradient(#ffab8c 0 25%,#f9685a 25% 63%,#d4434f 63%) }
.gauge { position:relative }
.phaseMark { position:absolute;inset-block:0;width:2px;background:#ffeb93;box-shadow:0 0 0 1px #451a2c }
.phaseMark.passed { opacity:.32 }
.lost { opacity:.62 }
.versus { position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:7%;max-width:43px }
@media(max-width:550px){
  .duel { gap:8%;margin-bottom:8px }
  .portrait { width:32px }
  .fighter { gap:6px }
  .caption strong,.numeric b { font-size:12px }
  .charging,.numeric small { font-size:10px }
  .gauge { height:9px;margin:2px 0 3px }
  .numeric { flex-wrap:wrap;gap:0 2px }
}
@media(max-width:420px){
  .portrait { display:none }
}
</style>
