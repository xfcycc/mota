<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { initialSkills, jobs, mentorKeys, passiveText, skills, rhythm } from './content/jobs'
import { gear, items } from './content/items'
import { foeMap } from './content/enemies'
import { places } from './content/dialogue'
import { teacherHint } from './content/lessons'
import { preferences, tour, whereabouts } from './content/outings'
import { mentorIcon, skillIcon } from './icons'
import { attributes, startingGear } from './inventory'
import { taken, type Job } from './model'
import { training, treasures } from './quests'
import { dialogue } from './residents'
import { useSession } from './session'
import Art from './Art.vue'
import MentorLesson from './MentorLesson.vue'
import MentorSprite from './MentorSprite.vue'
import VoiceReplay from './VoiceReplay.vue'
import { narration } from './voice'

const {
  run,stats,panel,local,open,close,focus,refundablePoints,respec,objective,
  chooseJob,prepareRetry,job,firstMeeting,conversation,voice,
}=useSession()
const name=ref('')
const mentor=computed(()=>mentorKeys.indexOf(focus.value) as Job)
const subject=computed(()=>jobs[mentor.value])
const demo=ref(0)
const intro=computed(()=>{
  const j=mentor.value
  return attributes({ ...run.value, job:j, equipped:startingGear(j), growth:{},passiveLevel:1 })
})
const npcText=computed(()=>dialogue(run.value,focus.value,firstMeeting.value))
const redirect=computed(()=>[
  '这个交给'+job.value.mentor+'吧。学完了找我试招。嗯，我也有点想知道它能不能接在二刀流后面。',
  '我可以替你鉴定，收三枚金币。或者，请'+job.value.mentor+'免费教你。哎，怎么走得这么快？',
  '咦，你是来改信阿克西斯教的？……找'+job.value.mentor+'啊。那你走之前，能不能顺便在这张纸上签个名？',
  '这件东西应当拿给'+job.value.mentor+'。我可以替你看好行李。面包也是，我向你保证。',
][mentor.value])
const lesson=computed(()=>training(run.value))
// 一次见面只打一次招呼。交出最后一件教材后，师父不会在答话中途又问好。
const teaching=panel.value==='mentor' && mentor.value===run.value.job && lesson.value.ready.length>0
const greeting=computed(()=>{
  if (run.value.victory && mentor.value===run.value.job) return npcText.value
  if (teaching) return subject.value.motto
  if (run.value.job===null) {
    if (run.value.storyLog.includes('meet'+mentor.value+'.pitch')) return preferences[mentor.value].offer
    return firstMeeting.value ? '' : preferences[mentor.value].again
  }
  return tour(run.value)[mentor.value].line
})
const greetingLine=computed(()=>({speaker:subject.value.mentor,words:greeting.value}))
const advice=computed(()=>{
  if (run.value.job===null) return
  const {ready,missing,locked}=lesson.value
  if (mentor.value===run.value.job && !ready.length) {
    return {speaker:subject.value.mentor,words:teacherHint(run.value.job,missing[0],locked)}
  }
  if (mentor.value!==run.value.job && ready.length) return {speaker:subject.value.mentor,words:redirect.value}
})
function greet() {
  if (advice.value) void voice.play(greetingLine.value,advice.value)
  else void voice.play(greetingLine.value)
}
// 拜师后先读旧信，等导师面板首次可见时才问候。授课和闲聊返回时不重复。
if (panel.value==='mentor') {
  if (!conversation.value) greet()
  else watch(()=>!!conversation.value,active=>{
    if (!active && panel.value==='mentor') greet()
  },{once:true})
}
const ending=computed(()=>[
  taken(run.value,'f8.S')?'你身上的断剑震动起来。':'一道礼剑的残影在王座前浮现。',
  '你把旧信翻到背面，将街坊的名字一个个抄进申诉书。纸上浮出一行字。「异议已受理。请余烬王国第七十二代魔王赴百层开天台陈情。」',
  '烽火逐座亮起。你敲了两下铜铃。很远的地方，有人替你敲了第三下。',
].map(narration))
if (panel.value==='ending') void voice.play(ending.value[0],...ending.value.slice(1))
const relics=computed(()=>treasures(run.value))
const finalBattle=computed(()=>run.value.records[0])
</script>
<template>
  <template v-if="panel==='defeat'">
    <div class="speaker setback">
      <Art :kind="'foe.'+foeMap[finalBattle.target!]"/>
      <div>
        <h3>{{ finalBattle.title }}</h3>
        <template v-if="finalBattle.enemyMax && finalBattle.enemyLeft!==undefined">
          <p>战败时敌方生命 {{ finalBattle.enemyLeft }} / {{ finalBattle.enemyMax }}</p>
          <div class="meter" aria-hidden="true"><i :style="{width:finalBattle.enemyLeft/finalBattle.enemyMax*100+'%'}"></i></div>
        </template>
        <small>{{ finalBattle.actions }} 次行动　受伤 {{ finalBattle.received }}　恢复 {{ finalBattle.healed }}</small>
      </div>
    </div>
    <div class="entry">
      <h3 class="withIcon"><Art kind="heart"/>已回到战前 · 生命 {{ run.hp }} / {{ stats.max }}</h3>
      <p v-if="finalBattle.refunded" class="reward withIcon"><Art :kind="items[finalBattle.item].icon"/>已返还 {{ items[finalBattle.item].name }} ×1</p>
      <p v-if="run.storedCharge">保留 {{ run.storedCharge }} 点{{ job.resource }}</p>
      <p>可以无限次挑战。战前状态相同，结果也相同。试试调整出招顺序，或回地图寻找补给。</p>
    </div>
    <div class="actions stickyActions">
      <button class="btn" @click="open('records',true)">查看战报</button>
      <button class="btn" @click="close">返回地图</button>
      <button class="primary" @click="prepareRetry">调整后再战</button>
    </div>
  </template>
  <template v-else-if="panel==='ending'">
    <div class="coronation">
      <Art kind="crown"/><small>第七十二代魔王</small><h2>余烬之王</h2><b>{{ run.name }}</b>
    </div>
    <p v-for="line in ending" :key="line.words" class="prose">{{ voice.caption(line) }}<VoiceReplay :line="line"/></p>
    <div class="rewardLine">金币 +{{ finalBattle.gold }}　界石 +1　{{ gear['seal'+run.job].name }}
      <div v-if="finalBattle.levelUp">{{ finalBattle.levelUp }}</div>
      <div v-if="finalBattle.experience">历练 +{{ finalBattle.experience }}</div>
      <div v-if="finalBattle.supply">旧版战后补给 +{{ finalBattle.supply }}</div>
      <div v-if="finalBattle.growth">{{ finalBattle.growth }}</div>
    </div>
    <p class="subtle">共击败 {{ run.kills }} 名敌人，走过 {{ run.steps }} 格。你的家已在 1F 王宫旧区开放。</p>
    <div class="actions"><button class="btn" @click="open('archives',true)">保存进度</button><button class="primary" @click="close">继续探索</button></div>
  </template>
  <template v-else>
    <template v-if="panel==='mentor' && subject">
      <div class="speaker">
        <button class="mentorPreview" :aria-label="'观看'+subject.mentor+'演示'" title="点击看招式" @click="demo++">
          <MentorSprite v-if="demo" :key="demo" :kind="'master'+mentor" :pose="3" @done="demo=0"/>
          <Art v-else :kind="mentorIcon(mentor)"/>
          <span v-if="!demo" aria-hidden="true">▶</span>
        </button>
        <div><small>{{ subject.title }}导师 · {{ subject.epithet }}</small><h2>{{ subject.mentor }}</h2>
          <p v-if="greeting">{{ voice.caption(greetingLine).replaceAll('{姓名}',()=>run.name) }}<VoiceReplay :line="greetingLine"/></p>
        </div>
      </div>
      <template v-if="run.job===null">
        <div class="statGrid">
          <div v-for="([title,n]) in [['生命',intro.max],['物攻',intro.atk],['法攻',intro.mag],['防御',intro.def],['速度',intro.speed],['格挡',intro.block+'%'],['穿透',intro.pen+'%'],['暴击',intro.crit+'%'],['闪避',intro.dodge+'%']]" :key="title"><small>{{ title }}</small><b>{{ n }}</b></div>
        </div>
        <p class="prose"><b>{{ subject.passive }} · 1 级</b>　{{ passiveText(mentor,1) }}{{ subject.trait }}</p>
        <p class="subtle">{{ rhythm }}</p>
        <div v-for="k in initialSkills(mentor)" :key="k" class="skillIntro"><Art :kind="skillIcon(mentor,k)"/> <b>{{ skills[mentor][k].name }}</b> · {{ k==='E'?'每场一次':'冷却 '+skills[mentor][k].cd+' 次行动' }}<br>{{ skills[mentor][k].info }}</div>
        <label class="nameField" v-if="local">冒险者姓名<input v-model="name" maxlength="12" placeholder="旅人" autocomplete="off"/></label>
        <div class="actions stickyActions">
          <button class="btn" @click="close">再想想</button>
          <button v-if="local" class="primary" @click="chooseJob(mentor,name)">向{{ subject.mentor }}拜师</button>
        </div>
      </template>
      <template v-else-if="mentor===run.job">
        <MentorLesson :hint="advice"/>
        <details class="entry">
          <summary>{{ subject.passive }} · {{ run.passiveLevel }} 级</summary>
          <p>{{ subject.trait }}</p>
        </details>
        <div class="actions"><button class="btn" @click="open('skills',true)">技能编排</button>
          <button class="btn" :disabled="!refundablePoints" @click="respec">免费洗点</button>
        </div>
      </template>
      <p v-else-if="advice" class="subtle">{{ voice.caption(advice) }}<VoiceReplay :line="advice"/><br>{{ whereabouts(run,run.job) }}。</p>
    </template>
    <template v-if="panel==='journey'">
      <h3>{{ objective.title }}</h3>
      <p>{{ objective.note }}</p>
      <details class="entry">
        <summary>{{ places[run.scene].title }}</summary>
        <p v-for="line in places[run.scene].paragraphs.map(narration)" :key="line.words">{{ voice.caption(line) }}<VoiceReplay :line="line"/></p>
      </details>
      <div class="entry">
        <small>{{ job.title }} · 职业传承</small>
        <h3>{{ lesson.title }}</h3><p>{{ lesson.hint }}</p>
        <p v-if="!lesson.ready.length && run.job!==null">{{ whereabouts(run,run.job) }}。</p>
        <small v-if="lesson.locked && lesson.ready.length">旧物要等学完{{ job.clue }}那一课，师父才能接着讲。</small>
        <p v-for="item in lesson.missing" :key="item.id">{{ item.source }}　{{ item.name }} · {{ item.reward }}</p>
      </div>
      <article v-for="r in relics" :key="r.key" class="entry itemLine">
        <Art :kind="gear[r.item].icon"/>
        <div>
          <h3 :class="'rank'+gear[r.item].grade">{{ gear[r.item].name }}</h3>
          <small>{{ r.found?'已取得':r.clue }}</small>
        </div>
      </article>
    </template>
  </template>
</template>
<style scoped>
.setback { background:linear-gradient(90deg,#1a172342,#181828ed 40%,#171929ee),var(--landscape) center 68%/cover;border:1px solid #af7e61;border-radius:4px;padding:14px;gap:10px }
.setback>div { flex:1 }
.setback .meter { margin:6px 0 9px;height:10px }
.setback>.art { filter:drop-shadow(0 4px 2px #160f2690) }
.setback p { font-size:14px }
.mentorPreview { position:relative;flex:none;width:clamp(82px,25%,125px);aspect-ratio:1 }
.mentorPreview .art { width:100%;display:block;filter:drop-shadow(0 3px 2px #64402c26) }
.mentorPreview span:last-child:not(.art) {
  position:absolute;right:0;bottom:0;font-size:10px;line-height:21px;width:23px;padding-left:2px;
  background:#27344e;color:#fff5ce;border:1px solid #ffecc5;border-radius:50%
}
</style>
