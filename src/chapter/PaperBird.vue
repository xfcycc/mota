<template>
  <button type="button" class="paperBird" aria-label="公会纸鸟，接过飞剑上的委托" title="公会纸鸟">
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="#fff6da" stroke="#4c2a35"
      stroke-width="2.7" stroke-linejoin="round">
      <g class="farWing">
        <path d="M21 37 17 6 44 33 36 45Z" fill="#efcd95"/>
        <path d="M17 6 31 34 22 30Z" fill="#fffbe6" stroke="none"/>
      </g>
      <path d="M34 37 61 25 51 40 59 44 34 46Z" fill="#ffe9b3"/>
      <path d="M38 42 60 26 50 41Z" fill="#ce8957" stroke="none"/>
      <path d="M3 28 16 19 29 34 49 33 33 51 20 46 14 29Z"/>
      <path d="M16 21 14 29 4 28Z" fill="#f0a042" stroke-width="1.5"/>
      <path d="M17 27 29 37 33 49 21 45Z" fill="#e6b678" stroke="none"/>
      <circle cx="18" cy="25" r="2.1" fill="#43232e" stroke="none"/>
      <g class="nearWing">
        <path d="M23 39 54 5 46 32 33 44Z" fill="#fffdf2"/>
        <path d="M24 39 53 8 37 36Z" fill="#ffe7a8" stroke="none"/>
        <path d="M24 39 37 36 52 13 45 31 33 43Z" fill="#c98655" stroke="none"/>
        <path d="M24 39 37 36 53 8" fill="none" stroke="#955331" stroke-width="1.5"/>
      </g>
      <path d="m28 46-3 11 6-4 4 4 1-12" fill="#c73629" stroke-width="2"/>
      <circle cx="31" cy="43" r="7" fill="#c03426" stroke-width="2"/>
      <path d="m31 39 3 4-3 4-3-4Z" fill="#ffdd75" stroke="none"/>
    </svg>
  </button>
</template>

<style scoped>
.paperBird {
  position:absolute;width:100%;height:100%;pointer-events:auto;z-index:2;
  border-radius:50%;transition:left .24s ease-out,top .24s ease-out,opacity .16s;
  background:radial-gradient(ellipse,#fffac5c9 3%,#ffc54766 42%,transparent 72%)
}
.paperBird.quiet { opacity:0;pointer-events:none }
.paperBird::before {
  content:"";position:absolute;inset:82% 16% 0;
  background:radial-gradient(ellipse,#43263b96,transparent 70%)
}
.paperBird svg {
  width:112%;margin-left:-6%;overflow:visible;scale:var(--face) 1;
  filter:drop-shadow(0 1px 1px #341c29) drop-shadow(0 0 3px #ffe189);
  animation:hoverBird 2.1s ease-in-out infinite
}
.paperBird:hover svg,.paperBird:focus-visible svg { filter:drop-shadow(0 0 4px #fff) brightness(1.12) }
.farWing { transform-origin:26px 37px;animation:flap .85s ease-in-out infinite }
.nearWing { transform-origin:26px 39px;animation:flap .85s ease-in-out infinite -.08s }
.delivery-enter-active { animation:deliver 1.35s ease-out both }
.delivery-enter-active svg { animation:none }
.delivery-enter-active :is(.farWing,.nearWing) { animation-duration:.28s }
@keyframes deliver {
  0% { translate:calc(var(--face) * 38cqi) -80cqi;scale:.55 }
  45% { translate:calc(var(--face) * 19cqi) -21cqi;rotate:calc(var(--face) * -16deg) }
  74% { translate:calc(var(--face) * 5cqi) -6cqi;rotate:calc(var(--face) * 10deg) }
  100% { translate:0 -7%;rotate:0deg }
}
@keyframes hoverBird { 0%,100% { translate:0 -7% } 50% { translate:0 -16% } }
@keyframes flap { 0%,100% { transform:scaleY(1) } 52% { transform:scaleY(.18) } }
</style>
