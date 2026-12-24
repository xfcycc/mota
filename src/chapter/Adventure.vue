<script setup lang="ts">
import { computed, ref } from 'vue'
import { initialSkills, jobs, mentorKeys, skills } from './content/jobs'
import { gear, items } from './content/items'
import { sites } from './content/tower'
import { enemyArt } from './visuals'
import { places } from './content/dialogue'
import { lessonSource, teacherHint } from './content/lessons'
import { preferences, returnToTeacher, tour, whereabouts } from './content/outings'
import { mentorIcon, skillIcon } from './icons'
import { signatureLimit, taken, type Job } from './model'
import { caseReport, training, treasures } from './quests'
import CaseFiles from './CaseFiles.vue'
import { dialogue } from './residents'
import { useSession } from './session'
import Art from './Art.vue'
import MentorLesson from './MentorLesson.vue'
import MentorSprite from './MentorSprite.vue'
import VoiceReplay from './VoiceReplay.vue'
import { narration } from './voice'

const {
  run,stats,panel,local,open,close,focus,refundablePoints,respec,objective,
  chooseJob,prepareRetry,job,firstMeeting,returning,voice,scouted,askSui,
}=useSession()
const name=ref('')
const mentor=computed(()=>mentorKeys.indexOf(focus.value) as Job)
const subject=computed(()=>jobs[mentor.value])
const demo=ref(0)
const npcText=computed(()=>dialogue(run.value,focus.value,firstMeeting.value))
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
  if (mentor.value!==run.value.job && ready.length)
    return {speaker:subject.value.mentor,words:returnToTeacher(mentor.value,job.value.mentor)}
})
function greet() {
  if (advice.value) void voice.play(greetingLine.value,advice.value)
  else void voice.play(greetingLine.value)
}
// 从技能编排返回仍是同一次交谈，保留台词和手动重听入口。
if (panel.value==='mentor' && !returning.value) greet()
const relics=computed(()=>treasures(run.value))
const finalBattle=computed(()=>run.value.records[0])
</script>
<template>
  <template v-if="panel==='defeat'">
    <div class="speaker setback">
      <Art :kind="enemyArt(sites[finalBattle.target!])"/>
      <div>
        <h3>{{ finalBattle.title }}</h3>
        <template v-if="finalBattle.enemyMax && finalBattle.enemyLeft!==undefined">
          <p v-if="scouted(finalBattle.target)">战败时敌方生命 {{ finalBattle.enemyLeft }} / {{ finalBattle.enemyMax }}</p>
          <p v-else>战败时敌方剩余生命</p>
          <div class="meter" aria-hidden="true"><i :style="{width:finalBattle.enemyLeft/finalBattle.enemyMax*100+'%'}"></i></div>
        </template>
        <small>{{ finalBattle.actions }} 次行动　受伤 {{ finalBattle.received }}　恢复 {{ finalBattle.healed }}</small>
      </div>
    </div>
    <div class="entry">
      <h3 class="withIcon"><Art kind="heart"/>已回到战前 · 生命 {{ run.hp }} / {{ stats.max }}</h3>
      <p v-if="finalBattle.refunded" class="reward withIcon"><Art :kind="items[finalBattle.item].icon"/>已返还 {{ items[finalBattle.item].name }} ×1</p>
      <p v-if="run.storedCharge">保留 {{ run.storedCharge }} 点{{ job.resource }}</p>
    </div>
    <div class="actions stickyActions">
      <button class="btn" @click="askSui"><Art kind="sui"/>问问小穗</button>
      <button class="btn" @click="open('records',true)">查看战报</button>
      <button class="btn" @click="close">返回地图</button>
      <button class="primary" @click="prepareRetry">再次挑战</button>
    </div>
  </template>
  <template v-else-if="panel==='ending'">
    <div class="speaker caseFile">
      <Art kind="pass"/>
      <div><small>魔王城警备局　·　异常犯罪对策科　/　密件 001</small>
        <h2>杀死剑仙的第一堂课</h2>
        <p>主办　沈鸢　　协查人　未记载</p>
      </div>
    </div>
    <p v-for="line in caseReport" :key="line" class="prose">{{ line }}</p>
    <div class="entry">
      <small>侦探手记　·　获得称号</small>
      <h3>杀死勇者的人</h3>
      <p>{{ taken(run,'f8.S')?'断剑被裹进旧报纸，压在案卷底下。':'现场只剩剑鞘。小穗蹲下来，把它描在了纸上。' }}</p>
    </div>
    <div class="rewardLine">战利品　金币 +{{ finalBattle.gold }}　界石 +1　{{ gear['seal'+run.job].name }}
      <div v-if="finalBattle.levelUp">{{ finalBattle.levelUp }}</div>
      <div v-if="finalBattle.experience">历练 +{{ finalBattle.experience }}</div>
      <div v-if="finalBattle.supply">旧版战后补给 +{{ finalBattle.supply }}</div>
      <div v-if="finalBattle.growth">{{ finalBattle.growth }}</div>
    </div>
    <p class="subtle">击败 {{ run.kills }} 名敌人，走过 {{ run.steps }} 格。1F 王宫旧区的取证工作室已解封。</p>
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
        <p class="prose">{{ subject.specialty }}</p>
        <div v-for="k in initialSkills(mentor)" :key="k" class="skillIntro">
          <Art :kind="skillIcon(mentor,k)"/><b>{{ skills[mentor][k].name }}</b>
          <span>{{ skills[mentor][k].brief }}</span>
        </div>
        <label class="nameField" v-if="local">侦探署名<input v-model="name" :maxlength="signatureLimit" :placeholder="run.name" autocomplete="off"/></label>
        <div class="actions stickyActions">
          <button class="btn" @click="close">再想想</button>
          <button v-if="local" class="primary" @click="chooseJob(mentor,name)">向{{ subject.mentor }}拜师</button>
        </div>
      </template>
      <template v-else-if="mentor===run.job">
        <MentorLesson :hint="advice"/>
        <div class="actions"><button class="btn" @click="open('skills',true)">技能编排</button>
          <button class="btn" :disabled="!refundablePoints" @click="respec">免费洗点</button>
        </div>
      </template>
      <p v-else-if="advice" class="subtle">{{ voice.caption(advice) }}<VoiceReplay :line="advice"/><br>{{ whereabouts(run,run.job) }}。</p>
    </template>
    <template v-if="panel==='journey'">
      <h3>{{ objective.title }}</h3>
      <p>{{ objective.note }}</p>
      <CaseFiles/>
      <details class="entry">
        <summary>{{ places[run.scene].title }}</summary>
        <p v-for="line in places[run.scene].paragraphs.map(narration)" :key="line.words">{{ voice.caption(line) }}<VoiceReplay :line="line"/></p>
      </details>
      <div class="entry">
        <small>{{ job.title }} · 职业传承</small>
        <h3>{{ lesson.title }}</h3><p>{{ lesson.hint }}</p>
        <p v-if="!lesson.ready.length && run.job!==null">{{ whereabouts(run,run.job) }}。</p>
        <small v-if="lesson.locked && lesson.ready.length">旧物要等学完{{ job.clue }}那一课，师父才能接着讲。</small>
        <p v-for="item in lesson.missing" :key="item.id">{{ lessonSource(run,item) }}　{{ item.name }} · {{ item.reward }}</p>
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
.caseFile { padding-bottom:10px;border-bottom:2px solid var(--clay) }
.caseFile small { color:var(--clay) }
.caseFile .art { width:60px }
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
