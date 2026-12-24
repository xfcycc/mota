<script setup lang="ts">
import { computed } from 'vue'
import type { Exchange } from './content/dialogue'
import { useSession } from './session'
import VoiceReplay from './VoiceReplay.vue'
import Art from './Art.vue'
import { caseFrame } from './caseArt'
import Portrait from './Portrait.vue'
import StoryPicture from './StoryPicture.vue'

const props=defineProps<{ exchange:Exchange }>()
const lines=computed(()=>props.exchange.lines.map((line,i)=>({line,...caseFrame(props.exchange.cue,i+1)})))
const { run,voice }=useSession()
</script>
<template>
  <div class="dialogueLines">
    <template v-for="({line,item,picture},i) in lines" :key="i">
      <p>
        <b :class="{ self:line.speaker==='你' }">{{ line.speaker==='你'?run.name:line.speaker }}</b>{{ voice.caption(line).replaceAll('{姓名}',()=>run.name) }}<VoiceReplay :line="line"/>
        <small v-if="line.evidence">{{ line.evidence }}</small>
      </p>
      <small v-if="item" class="caseItem">
        <Art :kind="item.icon"/>{{item.name}}
      </small>
      <StoryPicture v-if="picture && picture.start===i+1" :picture="picture"/>
      <div v-if="exchange.cue==='083' && i===1" class="photoCast">
        <span v-for="(name,id) in {youngSage:'陆长生',oldKing:'先王',instructor:'莱因哈特'}" :key="id">
          <Portrait :kind="id" :expression="1"/>{{name}}
        </span>
      </div>
    </template>
  </div>
</template>
<style scoped>
.dialogueLines p { line-height:1.7;margin-top:7px }
.dialogueLines b { color:var(--clay);margin-right:.7em }
.dialogueLines .self { color:var(--jade) }
.dialogueLines p small { display:block;color:var(--gold) }
.dialogueLines .storyStill { display:block;width:100%;max-width:680px;border-radius:4px;margin:12px auto }
.photoCast { display:flex;justify-content:space-evenly;text-align:center;font-size:13px;color:var(--gold) }
.photoCast .face { width:56px;margin:0 auto 4px }
</style>
