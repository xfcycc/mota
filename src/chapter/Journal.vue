<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSession } from './session'
import { adjustVolume, audible, fieldSound, toggleAudio, volume } from '../battle/audio'
import { scenes, sites } from './content/tower'
import { foeOf,foeMap } from './content/enemies'
import { gear,statText } from './content/items'
import { relicIds, relics } from './relics'
import { places, storyPages } from './content/dialogue'
import { flightNetwork,remaining } from './world'
import { enemyArt, enemyRank, siteArt } from './visuals'
import { relation } from './residents'
import { jobs, mentorKeys, rhythm } from './content/jobs'
import { tour } from './content/outings'
import Art from './Art.vue'
import DialogueLines from './DialogueLines.vue'
import { narration, recorded } from './voice'
import VoiceReplay from './VoiceReplay.vue'
defineProps<{musicTitle:string}>()
const { run:g,scene,panel,book,prefs,mapLabels,open,takeFlight,commit,voice,present }=useSession()
const paths=computed(()=>flightNetwork(g.value))
const tabs=['遗物','对手','装备','居民','见闻']
const tab=ref('遗物')
const chapters=storyPages(g.value)
const reading=ref(chapters.at(-1)!)
watch(reading,voice.stop)
watch(tab,voice.stop)
const endpoints=computed(()=>Object.keys(g.value.arrivals)
  .filter(k=>sites[k])
  .map(k=>{
    const s=scenes[sites[k].scene],same=sites[k].scene===g.value.scene && g.value.pos===g.value.arrivals[k]
    const origin=sites[k].target?.split('.')[0]
    return {key:k, scene:s,available:paths.value.has(k),same,info:sites[k].title, from:origin?scenes[origin].name:''}
  }))
// 同一兵种在不同楼层与岗位的数值不同，只合并相同配置的重复守军。
const catalog=computed(()=>{
  const seen=new Set<string>()
  return book.enemies.filter(k=>{
    const o=sites[k]
    const id=[scenes[o.scene].floor,foeMap[k],o.role,o.reinforcement,o.light].join('/')
    if (seen.has(id)) return false
    seen.add(id)
    return true
  }).sort((a,b)=>scenes[sites[a].scene].floor-scenes[sites[b].scene].floor)
})
const placeMarks=computed(()=>Object.entries(g.value.marks).map(([id,name])=>{
  const [k,p]=id.split(':')
  const level=scenes[k]
  return {id, name, floor:level.floor, title:level.name, x:Number(p)%level.width+1, y:Math.floor(Number(p)/level.width)+1}
}))
</script>
<template>
  <template v-if="panel==='chronicle'">
    <select v-model="reading" aria-label="回顾剧情与授课" class="chapterSelect">
      <option v-for="chapter in chapters" :key="chapter.key" :value="chapter">{{ chapter.title }}</option>
    </select>
    <p v-for="line in reading.paragraphs.map(narration)" :key="line.words" class="prose">{{ voice.caption(line) }}<VoiceReplay :line="line"/></p>
    <article v-for="part in reading.exchanges" :key="part.title" class="entry">
      <div class="between">
        <h3>{{ part.title }}</h3>
        <button v-if="voice.enabled.value && part.lines.some(recorded)" class="btn small" @click="present([part],{auto:true})">重播本段</button>
      </div>
      <DialogueLines :exchange="part"/>
    </article>
  </template>
  <template v-else-if="panel==='fly'">
    <p class="subtle">只飞往已走通、当前无伤连通的落点。灰色落点的通道可能有阻挡或射线，先在地图上走通安全路线。</p>
    <div class="entryGrid floorList">
      <template v-for="n in 10" :key="n">
        <section v-if="g.visited.some(k=>scenes[k].floor===n)" class="entry" :class="{current:n===scene.floor}">
          <div class="between"><h3>{{ n }}F {{ scenes['f'+n].name }}</h3><small v-if="n===scene.floor">当前</small></div>
          <p v-if="n===1&&!g.visited.includes('f1')">冒险者公会</p>
          <p v-else>{{ remaining(g,n) }}</p>
          <div class="landingList">
            <button v-for="place in endpoints.filter(e=>e.scene.floor===n)" :key="place.key"
              :disabled="!place.available || place.same" @click="takeFlight(place.key)">
              <span>{{place.scene.name}} · {{place.info}}<small>从{{place.from}}进入的落点</small></span><b>{{ place.same?'在此':place.available?'飞往':'未连通' }}</b>
            </button>
          </div>
        </section>
      </template>
    </div>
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
          <div class="itemLine"><Art :kind="enemyArt(sites[k])"/><div><b>{{ enemyRank(sites[k]) }} · {{ foeOf(sites[k]).species }}</b><p>{{ foeOf(sites[k]).traits }}</p></div></div>
          <p>{{ statText(foeOf(sites[k]).stats).replaceAll(' +',' ') }}</p>
          <b v-if="foeOf(sites[k]).hidden">{{ book.secrets.includes(foeMap[k])?foeOf(sites[k]).hidden:'？？？' }}</b>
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
    <template v-else-if="tab==='居民'">
      <p>已结识 {{ book.people.length }} / 24</p>
      <div class="entryGrid">
        <article v-for="k in book.people" :key="k" class="entry itemLine">
          <Art :kind="siteArt(g,sites[k])"/>
          <div><b>{{sites[k].title}}</b><p>{{ g.flags[k]?relation(g,k):'曾经相遇' }} · {{ tour(g)[mentorKeys.indexOf(k)]?.where ?? scenes[sites[k].scene].name }}</p></div>
        </article>
      </div>
    </template>
    <template v-else>
      <button class="entry storyEntry" @click="open('chronicle',true)">
        <small>剧情回顾 · 一封迟到了十七年的信</small>
        <h3>{{ chapters.at(-1)?.title }}　›</h3>
      </button>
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
    <label class="setting"><div><b>{{scene.floor>1?'塔内标注':'主城标注'}}</b><p>显示人物、怪物与物件的简称。</p></div><input v-model="mapLabels" type="checkbox"/></label>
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
    <div class="speaker"><Art kind="tower"/><div><small>第一章 · 余烬王国</small><h2>魔王死后的第十七年</h2></div></div>
    <div class="entry"><h3>点选移动</h3><p>点人物、楼梯、商店或物品，自动走近并互动。点空地只走路，点自己停下，改点会取消上一个目标。门和特殊机关需站到旁边再点。手机长按、电脑右键标记格子。</p></div>
    <div class="entry"><h3>战斗与探查</h3><p>点普通怪自动走近开战，守将、精英和首领会先让你确认。先点「探查」，再点怪物可原地查看属性和战利品。点空地退出探查。</p></div>
    <div class="entry"><h3>战斗历练</h3><p>击败强敌获得更多历练。探查可看具体奖励。积满 10 点升到 2 级，多出的历练保留，本章最高 10 级。</p>
      <p>每升一级，职业属性自动提升，另得 1 点自由属性。点头像可分配给生命上限、物攻、法攻或防御，也可攒着以后再用。生命只补新增的上限，导师洗点只返还技能点。</p></div>
    <div class="entry"><h3>逐层突破</h3>
      <p>战中治疗和吸血能恢复旧伤，最多回到满血。可以留几只弱怪，等需要回血时再来。</p>
      <p>血瓶的位置和回复量进层时就能看到。只要打通一条路就能取药，外围的敌人可以留到以后。</p>
      <p><i class="rankMark sentry" aria-hidden="true"></i>守关怪　点选直接开战，获胜后物攻和法攻各 +2。</p>
      <p><i class="rankMark chief" aria-hidden="true"></i>楼层守将　2～9F 击败本层守将才能上楼，防御 +2。</p>
    </div>
    <div class="entry"><h3>万界遗物</h3><p>拜师和首次抵达 10F、20F 等楼层时，从三件遗物中选一件。自动生效，洗点和重试都会保留。点角色查看本局遗物。</p>
      <p>精英有 3 个词条，整十层首领有 6 个，其中分别有 1 个和 2 个强力词条。7F 炉心按精英计算。探查或暂停战斗可查看效果，金色星标代表强力词条。</p></div>
    <div class="entry"><h3>开局</h3><p>跟看板娘贝蒂聊聊喜欢的打法，出公会按外貌和地点找老师。认错人也可以接着聊，确认拜师才会定下职业。挑好遗物，带旧信去找烤摊旁的铜冠。</p>
      <p v-for="j in jobs" :key="j.title"><b>{{j.mentor}} · {{j.title}}</b>　{{j.style}}</p></div>
    <div class="entry"><h3>跟师父学招</h3><p>拜师信物可以当场练习。3F 的课本、6F 的手册和 9F 的残卷各教一招。师父在魔王城各处游玩，点当前目标可查去向。带着教材找到师父，选一件，再点你想说的话。没练的东西会留在包里，学过的课能在剧情里回顾。</p></div>
    <div class="entry"><h3>技能和普攻</h3><p>{{ rhythm }} 冷却按自身后续的正常行动计算。拜师自带 1 级核心被动和消耗职业资源的条件技。被动最多 4 级，三套预设共享被动与招式等级。免费洗点返还全部投入，保留编排。</p></div>
    <div class="entry"><h3>战斗与旅途</h3><p>装备到手后在装备页穿戴。战前最多选用一件战斗物品。</p><p>地图血瓶要主动点选才会使用。路过或满血时都能留着，换层后也可以回来取。小药和食物可带走。</p></div>
    <div class="entry"><h3>重复挑战</h3><p>战败或僵持后原地恢复战前生命、战斗道具和余火存量，保留战报。重试不限次，同一敌人、相同战前状态下的暴击、闪避和格挡结果固定。</p>
      <p>地图上只有致命的那一步会退回，之前受到的伤害保留。换层时更新自动档，刷新继续当前进度，另有三个手动档。</p></div>
  </template>
</template>
