<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSession } from './session'
import { adjustVolume, audible, fieldSound, toggleAudio, volume } from '../battle/audio'
import { scenes, sites } from './content/tower'
import { foeOf,foeMap } from './content/enemies'
import { gear,statText } from './content/items'
import { relicIds, relics } from './relics'
import { places } from './content/dialogue'
import { flightNetwork,remaining } from './world'
import { enemyArt, enemyRank } from './visuals'
import { caseReport } from './quests'
import { jobs } from './content/jobs'
import Art from './Art.vue'
import { narration } from './voice'
import VoiceReplay from './VoiceReplay.vue'
defineProps<{musicTitle:string}>()
const { run:g,scene,panel,book,prefs,mapLabels,open,takeFlight,commit,voice,scouted }=useSession()
const tabs=['遗物','对手','装备','见闻']
const tab=ref('遗物')
watch(tab,voice.stop)
// 飞行菜单每层只留一个入口。室内和捷径仍参与安全路线判定与奇案带路。
const floors=computed(()=>{
  const run=g.value, paths=flightNetwork(run)
  return run.visited.map(k=>scenes[k]).filter(s=>s.key==='f'+s.floor)
    .sort((a,b)=>a.floor-b.floor).map(s=>{
      const entries=s.floor===1?['f1.U','f1.G']:s.floor===4?['f4.D','f4.Z']:[s.key+'.D']
      const key=entries.find(k=>paths.has(k))
      const same=!!key && s.key===run.scene && run.arrivals[key]===run.pos
      const landing=key==='f1.U'?'北门':key==='f1.G'?'公会门前':key==='f4.Z'?'东廊侧梯':'入口'
      return {floor:s.floor,name:s.name,key,same,landing,...remaining(run,s.floor)}
    })
})
// 万界志保留历次见过的名字，同一配置优先展示本局实际探查过的守军。
const catalog=computed(()=>{
  const entries=new Map<string,string>()
  for (const k of book.enemies) {
    const o=sites[k]
    const id=[scenes[o.scene].floor,foeMap[k],o.role,o.reinforcement,o.light].join('/')
    if (!entries.has(id) || scouted(k)) entries.set(id,k)
  }
  return [...entries.values()].sort((a,b)=>scenes[sites[a].scene].floor-scenes[sites[b].scene].floor)
})
const placeMarks=computed(()=>Object.entries(g.value.marks).map(([id,name])=>{
  const [k,p]=id.split(':')
  const level=scenes[k]
  return {id, name, floor:level.floor, title:level.name, x:Number(p)%level.width+1, y:Math.floor(Number(p)/level.width)+1}
}))
</script>
<template>
  <template v-if="panel==='fly'">
    <div class="floorList">
      <button v-for="f in floors" :key="f.floor" class="entry" :class="{current:f.floor===scene.floor}"
        :disabled="!f.key || f.same" @click="f.key && takeFlight(f.key)">
        <b>{{ f.floor }}F</b>
        <span>{{ f.name }}<small v-if="f.floor===scene.floor">当前</small></span>
        <small v-if="f.bottles" class="stock">血瓶 ×{{ f.bottles }}</small>
        <strong>{{ !f.key?'未连通':f.same?'已在'+f.landing:'飞往'+f.landing }}</strong>
      </button>
    </div>
    <p v-if="floors.some(f=>!f.key)" class="subtle">未连通的入口需要先走通一条没有阻挡和射线的路线。</p>
    <details class="entry">
      <summary>已探索区域的剩余物资</summary>
      <p v-for="f in floors" :key="f.floor"><b>{{ f.floor }}F</b>　{{ f.summary }}</p>
    </details>
    <h3 class="subhead">地图标记</h3>
    <div v-if="!placeMarks.length" class="subtle">右键或长按格子可以标记，标记本身不会移动角色。</div>
    <div v-for="m in placeMarks" :key="m.id" class="between">
      <span>{{ m.floor }}F {{m.title}} · {{m.name}}（{{m.x}}，{{m.y}}）</span>
      <button class="small btn" @click="delete g.marks[m.id];commit('已移除标记')">移除</button>
    </div>
  </template>
  <template v-else-if="panel==='collection'">
    <div class="pills"><button v-for="t in tabs" :key="t" :aria-pressed="tab===t" @click="tab=t">{{t}}</button></div>
    <p v-if="tab!=='见闻'" class="subtle">跨存档保留在本机，只收录见闻。读档不会把本局以外的物品带回来。</p>
    <template v-if="tab==='遗物'">
      <h3>已收集 {{ book.relics.length }} / {{ relicIds.length }}</h3>
      <p v-if="!book.relics.length" class="subtle">拜师时选择第一件遗物，首次抵达 10F 再选一件。</p>
      <div class="entryGrid">
        <div v-for="id in book.relics" :key="id" class="entry itemLine">
          <Art :kind="relics[id].icon"/>
          <div><small>{{ relics[id].grade }} · {{ relics[id].job===undefined?'通用':jobs[relics[id].job!].title }} · {{ relics[id].style }}</small>
            <h3>{{ relics[id].name }} <small v-if="g.relics.includes(id)" class="reward">本局生效</small></h3>
            <p>{{ relics[id].effect }}</p>
          </div>
        </div>
      </div>
    </template>
    <template v-else-if="tab==='对手'">
      <p v-if="!catalog.length" class="subtle">北门之外才有对手。</p>
      <div class="entryGrid">
        <details v-for="k in catalog" :key="k" class="entry">
          <summary>{{ scenes[sites[k].scene].floor }}F　<i v-if="sites[k].role" :class="['rankMark',sites[k].role]" aria-hidden="true"></i>{{ sites[k].title }}</summary>
          <template v-if="scouted(k)">
            <div class="itemLine"><Art :kind="enemyArt(sites[k])"/><div><b>{{ enemyRank(sites[k]) }} · {{ foeOf(sites[k]).species }}</b><p>{{ foeOf(sites[k]).traits }}</p></div></div>
            <p>{{ statText(foeOf(sites[k]).stats).replaceAll(' +',' ') }}</p>
            <b v-if="foeOf(sites[k]).hidden">{{ book.secrets.includes(foeMap[k])?foeOf(sites[k]).hidden:'？？？' }}</b>
          </template>
          <small v-else>本局未探查</small>
        </details>
      </div>
    </template>
    <template v-else-if="tab==='装备'">
      <p v-if="!book.gear.length" class="subtle">获得装备后在这里查看。</p>
      <div class="entryGrid">
        <div v-for="k in book.gear" :key="k" class="entry">
          <div class="itemLine"><Art :kind="gear[k].icon"/><div><b>{{ gear[k].name }}</b><p>{{ statText(gear[k].stats) }}</p></div></div>
          <small>{{ gear[k].effect }}</small>
        </div>
      </div>
    </template>
    <template v-else>
      <details v-if="g.victory" class="entry">
        <summary>密件 001　·　结案回执</summary>
        <p v-for="line in caseReport" :key="line">{{ line }}</p>
      </details>
      <h3>本局风物志</h3>
      <div class="entryGrid">
        <details v-for="key in g.visited" :key="key" class="entry">
          <summary>{{ places[key].title }}</summary>
          <p v-for="line in places[key].paragraphs.map(narration)" :key="line.words">{{ voice.caption(line) }}<VoiceReplay :line="line"/></p>
        </details>
      </div>
      <template v-if="book.stories.length">
        <h3>历次冒险</h3>
        <div v-for="k in book.stories" :key="k" class="entry">{{k}}</div>
      </template>
    </template>
  </template>
  <template v-else-if="panel==='settings'">
    <label class="setting"><div><b>快捷战斗</b><p>跳过普通战演出。守将、精英和首领仍需确认。</p></div><input v-model="prefs.quick" type="checkbox"/></label>
    <label class="setting"><div><b>显示危险区域</b><p>标出弓手射线、夹击和军旗受益者。</p></div><input v-model="prefs.danger" type="checkbox"/></label>
    <label class="setting"><div><b>{{scene.floor>1?'塔内标注':'主城标注'}}</b><p>显示人物、怪物和地标的简称。</p></div><input v-model="mapLabels" type="checkbox"/></label>
    <label class="setting"><div><b>背景音乐</b><p>{{musicTitle}}</p></div><input v-model="prefs.music" type="checkbox"/></label>
    <label class="setting"><b>音乐音量 · {{prefs.musicVolume}}%</b>
      <input v-model.number="prefs.musicVolume" type="range" min="0" max="100" :disabled="!prefs.music"/>
    </label>
    <label class="setting"><b>剧情配音</b><input v-model="prefs.voice" type="checkbox"/></label>
    <label class="setting"><b>配音音量 · {{prefs.voiceVolume}}%</b>
      <input v-model.number="prefs.voiceVolume" type="range" min="0" max="100" :disabled="!prefs.voice"/>
    </label>
    <label class="setting"><b>游戏音效</b><input :checked="audible" type="checkbox" @change="toggleAudio"/></label>
    <label class="setting"><b>音效音量 · {{volume}}%</b>
      <input type="range" min="0" max="100" :value="volume" :disabled="!audible" @input="adjustVolume" @change="fieldSound('key')"/>
    </label>
    <div class="setting"><b>战斗速度</b><div class="pills"><button v-for="v in [1,2,4]" :key="v" :aria-pressed="prefs.speed===v" @click="prefs.speed=v">{{v}}×</button></div></div>
    <div class="actions"><button class="btn" @click="open('help',true)">冒险指南</button><button class="btn" @click="open('archives',true)">存读档</button></div>
  </template>
  <template v-else>
    <div class="speaker"><Art kind="notes"/><div><small>第一章 · 魔王城异常事件簿</small><h2>杀死剑仙的第一堂课</h2></div></div>
    <div class="entry"><h3>点选移动</h3><p>点人物、楼梯、商店或物品，自动走近并互动。点空地只走路，点自己停下，改点会取消上一个目标。门和特殊机关需站到旁边再点。手机长按、电脑右键标记格子。</p></div>
    <div class="entry"><h3>逛魔王城</h3><p>点右下角「全景」，选择建筑或人物就能走过去。拖动街景查看远处，点 ◎ 回到身边。用左下角的加减按钮或滚轮缩放。</p></div>
    <div class="entry"><h3>小穗的红线</h3><p>点地图下方的小穗，随时能聊两句。拜师后，遇到难对付的敌人也能请她出主意。她会告诉你哪里有值得试试的东西。先看奖励，想去再去。</p></div>
    <div class="entry"><h3>战斗与探查</h3><p>点普通怪走近开战，守将、精英和首领会先让你确认。先点「探查」再点怪物，可查看属性、技能和战利品。本局已探查的目标可在手册复查。</p></div>
    <div class="entry"><h3>战斗历练</h3><p>击败强敌可获得更多历练。升级提升职业属性，另得 1 点自由属性，点头像分配。</p></div>
    <div class="entry"><h3>逐层突破</h3>
      <p><i class="rankMark sentry" aria-hidden="true"></i>守关怪　点选直接开战，获胜后物攻和法攻各 +2。</p>
      <p><i class="rankMark chief" aria-hidden="true"></i>楼层守将　2～9F 击败本层守将才能上楼，防御 +2。</p>
    </div>
    <div class="entry"><h3>万界遗物</h3><p>拜师和首次抵达每个整十层时，任选一件遗物。已获得的遗物自动生效。</p>
      <p>探查精英和首领可查看词条，金色星标代表强力词条。</p></div>
    <div class="entry"><h3>开局</h3><p>找贝蒂拿便笺，再去城里找导师。拜师后职业固定。</p>
      <p v-for="j in jobs" :key="j.title"><b>{{j.mentor}} · {{j.title}}</b>　{{j.style}}</p></div>
    <div class="entry"><h3>跟师父学招</h3><p>把信物或教材交给师父，可学会新招或获得技能点。点当前目标查看师父去向。</p></div>
    <div class="entry"><h3>十界奇案</h3><p>抵达 2、3、4、5、6、8 层各开启一案。点「奇案」查线索，在现场交谈、取证、推理和验证。六案各得一本不同的职业教材，交给自己的师父学习。</p></div>
    <div class="entry"><h3>技能编排</h3><p>点选技能位装入招式，依次点两个同类位置可交换顺序。条件技从左到右优先发动，主动技按顺序循环。</p></div>
    <div class="entry"><h3>战斗与旅途</h3><p>装备到手后在装备页穿戴。战前最多选用一件战斗物品。</p><p>地图血瓶要主动点选才会使用。路过或满血时都能留着，换层后也可以回来取。小药和食物可带走。</p></div>
    <div class="entry"><h3>重复挑战</h3><p>战败或僵持后，生命、战斗道具和余火恢复到战前状态。每次再战都会重新判定暴击、闪避和格挡。</p>
      <p>地图上只有致命的那一步会退回，之前受到的伤害保留。换层时更新自动档，刷新继续当前进度，另有三个手动档。</p></div>
  </template>
</template>
