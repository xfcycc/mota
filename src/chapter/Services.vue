<script setup lang="ts">
import { computed, ref } from 'vue'
import { owns, slots, type Pet } from './model'
import { pets } from './content/jobs'
import { gear, grades, prices, shops, statText, items } from './content/items'
import { attributes, buy, companion, innCost, innPrice, offer, rest, sell, soldState } from './inventory'
import { dialogue } from './residents'
import { useSession } from './session'
import Art from './Art.vue'
import VoiceReplay from './VoiceReplay.vue'

const { run:g, stats, panel, venue, open, ask, commit, local, focus, selected, firstMeeting, voice }=useSession()
const greeting=computed(()=>({
  speaker:selected.value?.title??'',words:dialogue(g.value,focus.value,firstMeeting.value),
}))
const forge={speaker:'老巴',words:'传说跟着你走过的世界升阶。留好手里的界石。'}
const petsHint={speaker:'梅露',words:'军需区有只史莱姆在照顾受伤的小家伙。去旧城岗哨看看吧。'}
// 初见招呼已在进店前播放。点货架和柜台时不代替店主说话。
if (panel.value==='forge') void voice.play(forge)
else if (panel.value==='pets' && !g.value.pets.length) void voice.play(petsHint)
else if ((panel.value==='shop'||panel.value==='inn') && selected.value?.kind==='npc' && !firstMeeting.value) {
  void voice.play(greeting.value)
}
const selection=ref<string[]>([])
const grade=ref('全部'), slot=ref('全部')
const rate=computed(()=>innCost(g.value))
const goods=computed(()=>shops[venue.value]?.map(id=>offer(g.value,id))??[])
const forSale=computed(()=>g.value.gear.filter(id=>{
  const it=gear[id]
  return it.grade<4 && (grade.value==='全部'||grades[it.grade]===grade.value) && (slot.value==='全部'||it.slot===slot.value)
}))
const sale=computed(()=>soldState(g.value,selection.value))
const after=computed(()=>attributes({...g.value,equipped:sale.value.equipped}))
const visiting=computed(()=>panel.value==='pets' && local.value && ['inn.I','inn.P'].includes(focus.value) && g.value.scene==='inn')
const legends=computed(()=>g.value.gear.filter(id=>gear[id].grade===4))

function purchase(id:string) {
  if (!local.value || !shops[venue.value]?.includes(id)) return
  const o=offer(g.value,id)
  const red=id==='red'? '这把备用钥匙售出后不再补货。':''
  ask('买下'+o.name,red+'花费 '+o.price+' 金币，购买后还剩 '+(g.value.gold-o.price)+'。','确认购买',()=>commit(buy(g.value,id),'coin'))
}
function trade() {
  const x=sale.value,p=after.value
  const names=x.allowed.map(id=>gear[id].name).join('、')
  ask('回收 '+x.allowed.length+' 件装备',names+'\n出售后生命 '+x.hp+'/'+p.max+'，物攻 '+p.atk+'，法攻 '+p.mag+'，防御 '+p.def+'。\n金币 '+g.value.gold+' → '+(g.value.gold+x.money)+'，售出后无法买回。','确认出售',()=>{
    commit(sell(g.value,x.allowed),'coin')
    selection.value=[]
  })
}
function switchPet(id:Pet|null) {
  if (visiting.value) commit(companion(g.value,id),'talk')
}
</script>
<template>
  <div class="between balance">
    <b class="withIcon"><Art kind="coin"/>{{ g.gold }}</b>
    <span>生命 {{ g.hp }} / {{ stats.max }}</span>
  </div>
  <template v-if="panel==='shop'">
    <h3>{{ venue }}</h3>
    <p v-if="selected?.kind==='npc' && !firstMeeting" class="prose"><b>{{ selected.title }}</b>　{{ voice.caption(greeting) }}<VoiceReplay :line="greeting"/></p>
    <div v-if="venue==='七号铁匠铺'" class="actions">
      <button class="btn small" @click="open('sell',true)">出售装备</button>
      <button class="btn small" @click="open('forge',true)">传说升阶</button>
    </div>
    <article v-for="o in goods" :key="o.id" class="entry">
      <div class="itemLine">
        <Art :kind="o.icon"/><div><h3>{{ o.name }}</h3><p>{{ o.note }}</p></div>
      </div>
      <div class="between">
        <small>{{ o.waiting || (o.remaining?(items[o.id]?.heal?'全城同批剩余 ':'库存 ')+o.remaining:'售罄') }}</small>
        <button class="primary small" :disabled="!!o.waiting || !o.remaining || g.gold<o.price" @click="purchase(o.id)">{{ o.price }} 金币</button>
      </div>
    </article>
    <p v-if="['小青药摊','阿禾面包房','末日烧烤'].includes(venue)" class="subtle">奶油面包、烤蘑菇和中型药剂共用全城三份补给。</p>
  </template>
  <template v-else-if="panel==='sell'">
    <div class="actions">
      <select v-model="slot" aria-label="按部位筛选"><option value="全部">所有部位</option><option v-for="s in slots" :key="s">{{ s }}</option></select>
      <select v-model="grade" aria-label="按品质筛选"><option value="全部">所有品质</option><option v-for="s in grades.slice(0,4)" :key="s">{{ s }}</option></select>
    </div>
    <label v-for="id in forSale" :key="id" class="itemLine entry">
      <input type="checkbox" :value="id" v-model="selection"/>
      <Art :kind="gear[id].icon"/>
      <div><b>{{ gear[id].name }}</b> <small v-if="owns(g,id)">已穿戴</small>
      <p>{{ grades[gear[id].grade] }} · {{ statText(gear[id].stats) }}</p></div>
      <b>+{{ prices[gear[id].grade] }}</b>
    </label>
    <p class="subtle">传说与神话不可回收。卖掉穿戴中的装备会同时卸下。</p>
    <div class="actions"><button class="primary" :disabled="!sale.money" @click="trade">出售 {{ sale.allowed.length }} 件 · +{{ sale.money }} 金币</button></div>
  </template>
  <template v-else-if="panel==='forge'">
    <div class="speaker"><Art kind="anvil"/><p>「{{ forge.words }}」<VoiceReplay :line="forge"/></p></div>
    <div class="rewardLine">界石 ×{{g.bag.stone||0}}　可升至一阶</div>
    <div v-for="id in legends" :key="id" class="entry">
      <h3>{{ gear[id].name }} · 一阶</h3>
      <p>{{ statText(gear[id].stats) }}</p>
      <small>二阶预览 · {{ statText(Object.fromEntries(Object.entries(gear[id].stats).map(([k,v])=>[k,Math.round(v*1.3)]))) }}，保留特效。</small>
    </div>
    <p class="subtle">本章可以取得一阶传说。实际进入第二章后才能消耗 1 份界石升到二阶。</p>
  </template>
  <template v-else-if="panel==='inn'">
    <div class="speaker"><Art kind="hostess"/><p><b>梅露</b>　{{ firstMeeting?'月见旅馆':voice.caption(greeting) }}<VoiceReplay v-if="!firstMeeting" :line="greeting"/></p></div>
    <p class="prose">每晚 {{ innPrice }} 金币，恢复全部生命<b v-if="rate" class="reward">（+{{ stats.max-g.hp }}）</b>。</p>
    <div class="actions">
      <button class="btn" @click="open('pets',true)">驿站换伴</button>
      <button class="primary" :disabled="!rate || rate>g.gold" @click="ask('在旅馆住一晚','恢复到 '+stats.max+' 生命，房费 '+rate+' 金币，剩余 '+(g.gold-rate)+'。','住宿',()=>commit(rest(g),'drink'))">{{ rate===0?'生命已满':rate>g.gold?'金币不足':'付费住宿' }}</button>
    </div>
  </template>
  <template v-else-if="panel==='pets'">
    <p class="subtle">{{ visiting?'选择一只伙伴同行，另一只会在旅馆休息。':'在魔王城月见旅馆的驿站选择伙伴。' }}</p>
    <div v-if="!g.pets.length" class="speaker"><Art kind="pet"/><p>「{{ petsHint.words }}」<VoiceReplay :line="petsHint"/></p></div>
    <div v-for="id in g.pets" :key="id" class="entry">
      <div class="itemLine">
        <Art :kind="id==='stone'?'pet':'moth'"/>
        <div><h3>{{ pets[id].name }} {{ id===g.pet?'· 同行中':'' }}</h3><p>{{ pets[id].effect }}</p></div>
      </div>
      <button v-if="visiting" class="btn small" @click="switchPet(id===g.pet?null:id)">{{ g.pet===id?'留下休息':'一起出发' }}</button>
    </div>
  </template>
</template>
