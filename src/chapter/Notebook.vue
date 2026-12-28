<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { circles, type Profile } from './content/notebook'
import { useSession } from './session'
import { storeValue } from './storage'
import { remember } from './model'
import { fieldSound } from '../battle/audio'
import Portrait from './Portrait.vue'

const { roster,book,atTitle }=useSession()
const group=ref('全部'), query=ref('')
const tabs=['人物小传','人物关系','共同经历']
const stack=ref<{id:string;tab:string}[]>([])
const page=computed(()=>stack.value.at(-1))
const byId=computed(()=>new Map(roster.value.map(p=>[p.id,p])))
const person=computed(()=>byId.value.get(page.value?.id??''))
const groups=computed(()=>['全部',...new Set(roster.value.map(p=>p.group))])
const filtered=computed(()=>roster.value.filter(p=>(group.value==='全部'||group.value===p.group)
  && (p.name+p.role+p.group).includes(query.value.trim())))
const root=ref<HTMLElement>()
function unread(p:Profile) {
  return !book.seen.includes(p.id)||p.notes.some(n=>!book.seen.includes(p.id+'/'+n.key))
}
function read(id:string) {
  stack.value.push({id,tab:tabs[0]})
  fieldSound('book')
}
function filter(name:string) {
  group.value=name
  query.value=''
  stack.value=[]
}
watch(()=>[page.value?.id,page.value?.tab],()=>{
  const body=root.value?.parentElement
  if (body) body.scrollTop=0
  const p=person.value
  if (!p) return
  const before=book.seen.length
  remember(book.seen,p.id)
  if (page.value?.tab===tabs[2]) for (const n of p.notes) remember(book.seen,p.id+'/'+n.key)
  if (book.seen.length!==before) storeValue('book',book)
})
</script>
<template>
  <section ref="root" class="notebook">
    <template v-if="person && page">
      <div class="between">
        <button class="textButton" @click="stack.pop()">‹ {{stack.length>1?byId.get(stack[stack.length-2].id)?.name:'人物册'}}</button>
        <button v-if="stack.length>1" class="textButton" @click="stack=[]">全部人物</button>
      </div>
      <div class="spread">
        <aside>
          <div class="painting"><Portrait :kind="person.icon" :expression="0"/></div>
          <div><h2>{{person.name}}</h2><p v-if="person.role!==person.name">{{person.role}}</p>
          <button class="seal" @click="filter(person.group)">{{person.group}}　›</button></div>
        </aside>
        <div class="leaf">
          <nav><button v-for="t in tabs" :key="t" :aria-pressed="page.tab===t" @click="page.tab=t">{{t}}<i v-if="t===tabs[2] && unread(person)">◆</i></button></nav>
          <template v-if="page.tab===tabs[0]">
            <p class="bio">{{person.bio}}</p>
            <article v-if="person.notes.length" class="latest">
              <small>近记　/　{{person.notes.at(-1)?.title}}</small>
              <p>{{person.notes.at(-1)?.text}}</p>
            </article>
          </template>
          <template v-else-if="page.tab===tabs[1]">
            <article class="bond"><b>我</b><span>{{person.connection}}</span></article>
            <button v-for="r in person.relations" :key="r.id" class="bond" @click="read(r.id)">
              <Portrait :kind="byId.get(r.id)!.icon" :expression="0"/>
              <span><b>{{byId.get(r.id)?.name}}</b>{{r.label}}</span>›
            </button>
          </template>
          <template v-else>
            <article v-if="!person.notes.length" class="memory"><b>初识</b><p>{{person.bio}}</p></article>
            <article v-for="n in [...person.notes].reverse()" :key="n.key" class="memory"><b>{{n.title}}</b><p>{{n.text}}</p></article>
          </template>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="between index"><span>{{atTitle?'历次调查':'第一章　·　余烬王国'}}</span><input v-model="query" type="search" aria-label="查找人物" placeholder="查找人物"/></div>
      <div class="pills"><button v-for="name in groups" :key="name" :aria-pressed="group===name" @click="filter(name)">{{name}}</button></div>
      <p v-if="circles[group]" class="preface">{{circles[group]}}</p>
      <div class="album">
        <button v-for="p in filtered" :key="p.id" class="card" @click="read(p.id)">
          <div class="painting"><Portrait :kind="p.icon" :expression="0"/></div>
          <b>{{p.name}}</b><small>{{p.group}}</small>
          <i v-if="unread(p)" aria-label="有新手记">◆</i>
        </button>
      </div>
      <p v-if="!filtered.length" class="subtle">{{query?'没有找到这个名字。':'等遇见第一个人，就从这里写起。'}}</p>
    </template>
  </section>
</template>
<style scoped>
.index { color:var(--brass);font-size:13px;letter-spacing:.1em }
.index input { width:38%;max-width:190px;padding:7px 10px;border:1px solid #66637a;background:#11192b;border-radius:5px;color:var(--ink) }
.album { display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:14px }
.card { position:relative;display:grid;grid-template-rows:auto 1fr auto;justify-items:center;align-items:center;gap:4px;padding:5px 5px 11px;color:var(--ink);background:linear-gradient(#384058,#1e293d);border:1px solid #a68657;box-shadow:inset 0 0 0 3px #131927,0 4px #0c1424;border-radius:5px }
.card:hover,.card:focus-visible { border-color:var(--gold);background:#324657 }
.card b { margin-top:4px;font-family:"Songti SC",serif;font-size:18px;letter-spacing:.07em }
.card small,.preface { color:#d3bd98 }
.painting { width:100%;aspect-ratio:1;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at 50% 70%,#b9804e66,transparent 72%),repeating-linear-gradient(45deg,#ffd99406 0 1px,transparent 1px 7px),#172236;border-bottom:1px solid #cda05c77 }
.painting>* { width:100%;image-rendering:pixelated;filter:drop-shadow(0 5px 4px #100c1e77) }
.painting :deep(.art) { width:72% }
i { position:absolute;right:7px;top:4px;color:#ffe091;text-shadow:0 0 9px #ff8814;font-size:14px;font-style:normal }
.spread { display:grid;grid-template-columns:30% 1fr;gap:26px;margin:12px 0 6px }
aside { text-align:center;align-self:start;background:linear-gradient(#384058,#172034);padding:6px 6px 18px;border:1px solid #94734f }
aside h2 { margin:15px 0 7px;letter-spacing:.13em;color:var(--gold);font:700 25px "Songti SC",serif }
aside p { font-size:13px;color:var(--muted) }
.seal { border:1px solid #b88564;background:#663632;color:#ffe6bd;margin:6px 0 0;padding:5px 12px;border-radius:3px }
nav { display:flex;border-bottom:1px solid #81684c;margin-bottom:17px }
nav button { flex:1;position:relative;padding:10px 0 12px;font-size:15px;color:#b9c3d5;background:none;border:none }
nav i { right:0;top:0;font-size:10px }
nav [aria-pressed=true] { color:var(--gold);box-shadow:0 2px var(--gold);font-weight:bold }
.leaf p,.preface { line-height:1.95 }
.bio { font-size:18px;font-family:"Songti SC",serif;letter-spacing:.035em }
.latest { padding:14px 17px;background:#273347;border-left:2px solid var(--brass) }
.latest p,.memory p { margin:6px 0 0 }
.leaf small,.memory b,.bond b { color:var(--gold) }
.memory { padding:0 4px 20px 22px;margin-left:6px;border-left:1px solid #8e724c;position:relative }
.memory:before { position:absolute;content:"◆";left:-6px;top:3px;color:#deb76e;font-size:12px }
.bond { display:flex;align-items:center;gap:14px;width:100%;border:none;border-bottom:1px solid #4a5369;background:transparent;text-align:left;color:var(--ink);padding:13px 6px;line-height:1.7 }
.bond>span:last-of-type { flex:1 }
.bond b { display:block }
.bond>*:first-child { width:54px;flex:0 0 54px;text-align:center }
button.bond:hover { background:#273347 }
@media(max-width:600px){
  .album { grid-template-columns:repeat(3,minmax(0,1fr));gap:8px }
  .card b { font-size:14px;letter-spacing:0 }
  .card small { font-size:11px }
  .spread { display:block }
  aside { display:flex;align-items:center;gap:14px;text-align:left;padding:5px 10px 5px 5px }
  aside h2 { font-size:21px;margin:0 }
  aside p { margin:3px 0 }
  aside .painting { width:34% }
  .seal { font-size:12px;padding:3px 7px }
  nav { margin-top:10px }
  nav button { font-size:14px }
  .bio { font-size:16px }
}
</style>
