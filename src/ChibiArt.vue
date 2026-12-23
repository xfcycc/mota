<template>
  <!-- 同一套原画在地图、侧栏和战斗里按需缩放。 -->
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="steel" x2=".32" y2="1">
        <stop stop-color="#fff"/><stop offset=".52" stop-color="#dbf5ff"/><stop offset="1" stop-color="#7097ce"/>
      </linearGradient>
      <linearGradient id="gilt" x2=".15" y2="1">
        <stop stop-color="#fff7ac"/><stop offset=".37" stop-color="#ffdc4c"/><stop offset="1" stop-color="#ef8a1b"/>
      </linearGradient>
      <linearGradient id="scarlet" x2=".23" y2="1">
        <stop stop-color="#ff9276"/><stop offset=".42" stop-color="#ff5051"/><stop offset="1" stop-color="#c52254"/>
      </linearGradient>
      <radialGradient id="gel" cx=".39" cy=".28" r=".74">
        <stop stop-color="#eaff8c"/><stop offset=".4" stop-color="#acf654"/><stop offset=".8" stop-color="#62dc58"/><stop offset="1" stop-color="#20af76"/>
      </radialGradient>
      <g id="glint" fill="#fffde6"><path d="M0 -8Q1 -1 7 0Q1 1 0 8Q-1 1 -7 0Q-1 -1 0 -8"/></g>
      <g id="bright-eye">
        <ellipse rx="6.1" ry="9" fill="#292545"/>
        <path d="M-4 2Q0 5 4 1C4 9-3 10-4 2" fill="#3487bd"/>
        <ellipse cx="-1.7" cy="-4" rx="2.4" ry="2.9" fill="white"/><circle cx="2.1" cy="4" r="1.25" fill="#a9fbff"/>
      </g>

      <symbol id="art-H" viewBox="0 0 144 144">
        <g stroke="#353358" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
          <path fill="url(#scarlet)" d="M62 79C38 75 29 105 4 100L14 111 6 119Q23 124 41 113L27 127Q48 132 68 111Z"/>
          <path fill="#ac2153" stroke="none" d="M13 116Q36 114 51 90L60 103Q42 110 35 124L43 111Q25 118 13 116"/>
          <path fill="#584873" d="M48 112L49 121Q37 132 42 136H62L68 122 75 135H96Q101 124 88 121L87 111Z"/>
          <path fill="url(#steel)" d="M42 132Q44 120 62 126L61 134H42ZM76 126Q87 120 95 132L94 134H77Z"/>
          <path fill="#3275bc" d="M45 91L47 117Q67 124 89 117L91 90"/>
          <path fill="url(#steel)" d="M46 92L54 111 68 117 84 109 90 90Z"/>
          <path fill="url(#gilt)" d="M60 110L68 105 76 110 68 119Z" stroke-width="2.5"/>
          <path fill="url(#steel)" d="M52 92Q36 83 29 103L33 108Q44 112 52 102ZM94 92Q110 94 108 110H86Z"/>
          <path fill="#6164a1" d="M35 108Q32 122 44 120Q54 117 47 107ZM94 111Q94 121 104 119L111 111 105 104Z"/>
          <path fill="url(#scarlet)" d="M43 84L40 93Q63 107 91 98L98 86Z"/>
          <path fill="url(#steel)" d="M104 101L113 106 139 72 137 54 123 62Z"/>
          <path stroke="none" fill="#73bdea" d="M110 101L136 59 137 71 113 103Z"/>
          <path stroke="none" fill="white" d="M107 100L125 63 135 58Z"/>
          <path fill="url(#gilt)" d="M97 103L93 91Q96 87 102 93L119 105Q123 111 116 113L110 110 104 117 96 111 101 105Z"/>
          <circle cx="107" cy="102" r="4.3" stroke-width="2.2" fill="#50d9ff"/>
          <!-- 红羽盔、护颊与面部 -->
          <path fill="url(#scarlet)" d="M71 34Q78 4 49 5C35 3 19 14 17 30L28 25 24 36Q47 17 60 33Z"/>
          <path fill="#ffb27a" stroke="none" d="M23 22Q39 1 59 12Q43 8 35 19L37 15Z"/>
          <path fill="url(#gilt)" d="M56 28L56 19Q67 14 76 20L75 30"/>
          <path fill="url(#steel)" d="M25 69Q19 26 64 23Q110 19 114 61L108 82 32 85Z"/>
          <path fill="#96b9e0" stroke="none" d="M45 35Q19 52 32 74L53 58Z"/>
          <path d="M40 47Q50 32 66 31" stroke="white" stroke-width="6" fill="none"/>
          <path fill="#ffcd95" d="M35 64Q36 96 74 95Q106 95 107 66Q81 34 35 64Z"/>
          <path stroke="none" fill="#fff1ce" d="M45 64Q37 91 74 93Q107 93 104 67L79 58Z"/>
          <path fill="#a85c37" stroke-width="2.5" d="M42 80Q50 74 52 64L50 70Q61 69 67 60L66 67 79 60 91 65 89 60 103 68 105 55 39 51Z"/>
          <ellipse cx="53" cy="81" rx="7.6" ry="3.9" stroke="none" fill="#ffa193"/>
          <ellipse cx="95" cy="81" rx="7.6" ry="3.9" stroke="none" fill="#ffa193"/>
          <g stroke="none"><use href="#bright-eye" x="61" y="74"/><use href="#bright-eye" x="89" y="74"/></g>
          <path d="M69 81Q75 83 81 81C79 91 71 91 69 81Z" fill="#f56369" stroke-width="2.1"/>
          <path fill="url(#steel)" d="M35 56L48 60 44 90 30 83 25 60M102 58L108 83 115 76 114 55Z"/>
          <path fill="url(#gilt)" d="M27 56Q67 43 111 51L116 60Q74 53 29 65Z"/>
          <path fill="#fff7ae" stroke="none" d="M43 54Q75 46 108 53Q72 50 43 58Z"/>
          <path fill="url(#gilt)" d="M66 24L73 24 82 51 74 62 65 55 69 46Z" stroke-width="2.7"/>
          <path fill="#28c4ef" stroke-width="2" d="M74 44L80 51 74 58 68 52Z"/>
          <path fill="url(#steel)" d="M38 62Q23 59 14 43Q9 53 17 61L11 59Q12 76 31 78Z"/>
          <circle cx="34" cy="67" r="9" fill="url(#gilt)"/><circle cx="34" cy="67" r="4.7" fill="#15b3ee" stroke-width="2"/>
        </g>
        <use href="#glint" x="47" y="40"/><use href="#glint" x="129" y="75"/>
      </symbol>

      <symbol id="art-s" viewBox="0 0 100 100">
        <g stroke="#216355" stroke-width="3.4" stroke-linejoin="round">
          <path fill="#96e33b" d="M50 36Q45 7 76 9Q77 27 50 30Q36 13 25 19Q25 31 50 36Z"/>
          <path fill="none" stroke-width="2.5" d="M50 36Q53 24 63 19"/>
          <path fill="url(#gel)" d="M48 27C27 27 20 40 16 53C13 62 6 63 6 73C6 88 22 91 33 87Q49 94 68 87C85 92 96 83 94 71C92 61 86 61 84 52Q78 27 48 27Z"/>
          <path stroke="none" fill="#c5fe72" d="M13 74Q26 84 36 78Q50 84 66 78Q80 82 89 75Q83 88 68 83Q53 90 34 83Q19 87 13 74Z"/>
          <g fill="#233548" stroke="none">
            <ellipse cx="34" cy="59" rx="4.7" ry="7"/><ellipse cx="66" cy="59" rx="4.7" ry="7"/>
            <circle fill="white" cx="33" cy="56" r="1.9"/><circle fill="white" cx="65" cy="56" r="1.9"/>
            <ellipse fill="#ffa88c" cx="24" cy="67" rx="6" ry="3.7"/><ellipse fill="#ffa88c" cx="76" cy="67" rx="6" ry="3.7"/>
          </g>
          <path fill="#ff7b85" stroke="#34304f" stroke-width="2.5" d="M43 63Q50 66 57 63C56 75 44 75 43 63Z"/>
        </g>
        <ellipse fill="white" cx="34" cy="41" rx="9" ry="4.3" transform="rotate(-32 34 41)"/>
        <circle fill="white" cx="47" cy="35" r="2.7"/><use href="#glint" x="79" y="45"/>
      </symbol>

      <symbol id="art-g" viewBox="0 0 100 100">
        <g stroke="#403462" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
          <path fill="#7776bd" d="M22 55L11 88 39 82 67 91 76 58Z"/>
          <path fill="#494371" d="M29 61L30 80Q17 83 23 93H42L45 80 49 93H68Q73 83 58 81L62 60"/>
          <path d="M28 67L39 72M59 67L50 72M30 75L40 79M57 75L49 79" stroke="#fffbe3" stroke-width="4"/>
          <path fill="#fff9df" d="M10 39Q10 11 43 11Q77 11 77 40Q77 56 61 57V64Q45 70 28 64V57Q10 56 10 39Z"/>
          <path d="M38 66V60M50 66V60M43 49L40 54H47Z" fill="#4c3e71"/>
          <path d="M19 37Q16 54 30 51Q37 50 36 41ZM68 37Q71 54 58 51Q50 50 51 41Z" fill="#44396b"/>
          <circle cx="30" cy="45" r="3" fill="#8cfaff" stroke="none"/><circle cx="57" cy="45" r="3" fill="#8cfaff" stroke="none"/>
          <path fill="#9c8ada" d="M8 36Q4 8 41 6Q77 4 80 36L46 31 42 39 37 31Z"/>
          <path d="M12 26Q4 20 6 7L21 16Z M74 25Q85 20 81 6L66 15Z" fill="#ffeca8"/>
          <path d="M24 19L37 14" stroke="#e6d6ff" stroke-width="5"/>
          <path d="M43 12L50 20 43 29 36 20Z" fill="#ffbb27"/>
          <path fill="#fff7de" d="M71 64L82 38Q78 22 89 27Q102 26 94 41L84 68Q90 78 78 78Q64 83 67 68Z"/>
        </g>
      </symbol>

      <symbol id="art-X" viewBox="0 0 100 100">
        <g stroke="#412553" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round">
          <path fill="url(#scarlet)" d="M30 50Q9 47 4 30L5 73 17 66 27 73 12 90 50 84 88 90 74 72 85 66 96 73 96 30Q82 50 70 50Z"/>
          <path fill="#644080" d="M30 52Q18 74 28 92H44L50 82 56 92H72Q81 74 70 52Z"/>
          <path fill="#a667c1" d="M17 43Q18 19 50 20Q82 19 83 43C88 74 13 74 17 43Z"/>
          <path fill="#37244a" d="M20 43Q29 34 50 44Q71 34 80 43L75 55Q51 72 25 55Z"/>
          <path fill="url(#gilt)" stroke="none" d="M27 42L44 49Q29 60 27 42ZM73 42L56 49Q71 60 73 42Z"/>
          <path d="M41 57L44 62 47 57M53 57L56 62 59 57" fill="#fff" stroke-width="1.3"/>
          <path d="M20 39Q3 32 9 10L29 26ZM80 39Q97 32 91 10L71 26Z" fill="#f9c191"/>
          <path fill="url(#gilt)" d="M29 30L22 7 39 17 50 3 61 17 78 7 71 30Z"/>
          <path fill="#fb437f" d="M50 14L57 21 50 28 43 21Z"/>
          <path fill="url(#gilt)" d="M28 63L50 69 72 63 50 81Z"/><circle fill="#ed4181" cx="50" cy="73" r="6"/>
        </g>
      </symbol>
      <g id="key" stroke="var(--rim)" stroke-width="4" stroke-linejoin="round" transform="rotate(39 50 50)">
        <path fill="var(--mid)" fill-rule="evenodd" d="M43 48A21 21 0 1 1 57 48V66H69V76H57V81H66V92H43ZM41 28A9 9 0 1 0 59 28A9 9 0 1 0 41 28Z"/>
        <path fill="var(--lit)" stroke="none" d="M35 36A16 16 0 0 1 62 17Q40 10 35 36M46 49H51V88H46Z"/>
        <path d="M41 57H59" stroke-width="6" stroke-linecap="round"/>
        <path d="M41 56H59" stroke="var(--lit)" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g id="gate" stroke="var(--rim)" stroke-linejoin="round">
        <path stroke-width="4" fill="var(--mid)" d="M9 94V46A41 41 0 0 1 91 46V94Z"/>
        <path fill="none" stroke-width="5" stroke="var(--lit)" d="M14 82V46A36 36 0 0 1 86 46V82"/>
        <path stroke-width="3" fill="#855344" d="M20 93V46A30 30 0 0 1 80 46V93Z"/>
        <path stroke="#573747" stroke-width="3" d="M34 23V93M50 15V93M66 23V93"/>
        <path fill="var(--mid)" stroke-width="3" d="M6 76H94V86H6ZM6 39H94V49H6ZM37 6H63L58 22H42Z"/>
        <rect x="28" y="38" width="44" height="37" rx="10" stroke-width="4" fill="var(--mid)"/>
        <path stroke="var(--lit)" stroke-width="4" fill="none" stroke-linecap="round" d="M34 49Q34 43 40 43H60"/>
        <path fill="#382947" stroke="none" d="M46 58A8 8 0 1 1 54 58L57 68H43Z"/>
      </g>
      <g id="gem" stroke="var(--rim)" stroke-linejoin="round" stroke-width="4">
        <path fill="var(--mid)" d="M9 38L28 14H72L91 38 50 87Z"/>
        <path stroke="none" fill="var(--lit)" d="M12 38L29 16H71L88 38 50 29Z"/>
        <path stroke="none" fill="var(--rim)" opacity=".65" d="M12 39H88L50 84Z"/>
        <path stroke="none" fill="var(--mid)" d="M30 39L50 16 70 39 50 83Z"/>
        <path stroke="none" fill="var(--lit)" d="M30 39L50 16 70 39Z"/>
        <path stroke="#fff" stroke-linecap="round" d="M23 33L33 22H42"/>
        <use href="#glint" x="62" y="28" stroke="none"/>
      </g>
      <symbol id="art-k" viewBox="0 0 100 100"><use href="#key" class="yellow"/></symbol>
      <symbol id="art-u" viewBox="0 0 100 100"><use href="#key" class="blue"/></symbol>
      <symbol id="art-c" viewBox="0 0 100 100"><use href="#key" class="red"/></symbol>
      <symbol id="art-Y" viewBox="0 0 100 100"><use href="#gate" class="yellow"/></symbol>
      <symbol id="art-B" viewBox="0 0 100 100"><use href="#gate" class="blue"/></symbol>
      <symbol id="art-R" viewBox="0 0 100 100"><use href="#gate" class="red"/></symbol>
      <symbol id="art-r" viewBox="0 0 100 100"><use href="#gem" class="red"/></symbol>
      <symbol id="art-b" viewBox="0 0 100 100"><use href="#gem" class="blue"/></symbol>
      <symbol id="art-h" viewBox="0 0 100 100">
        <g stroke="#563552" stroke-width="4" stroke-linejoin="round">
          <path fill="#c2f7ff" d="M37 22H63V37A30 29 0 1 1 37 37Z"/>
          <path fill="#e59b57" d="M33 9H67L62 26H38Z"/>
          <rect x="30" y="21" width="40" height="10" rx="5" fill="#fffbea"/>
          <path fill="url(#scarlet)" stroke="none" d="M26 55C42 47 61 63 74 55A25 25 0 1 1 26 55Z"/>
          <path stroke="#fff" fill="none" stroke-width="7" stroke-linecap="round" d="M31 58Q32 50 41 47"/>
          <path stroke="#ffefdb" d="M51 58V77M41 68H61" stroke-width="6" stroke-linecap="round"/>
        </g>
      </symbol>
      <symbol id="art-T" viewBox="0 0 100 100">
        <g stroke-width="4" stroke="#804033" stroke-linejoin="round">
          <path fill="#ab6447" d="M41 59H59L56 92H44Z"/>
          <path fill="url(#scarlet)" d="M49 70Q15 62 31 28L38 38Q51 24 46 5Q69 15 66 36L74 28Q83 59 49 70Z"/>
          <path fill="#fff675" stroke="none" d="M49 64Q31 60 43 41L47 50 56 28Q76 61 49 64Z"/>
          <path fill="url(#gilt)" d="M30 59H70L61 74H39Z"/>
        </g>
      </symbol>
      <g id="stair" stroke="#415579" stroke-width="4" stroke-linejoin="round">
        <path fill="url(#steel)" d="M7 88V72H22V56H37V40H52V24H90V88Z"/>
        <path fill="#769ece" d="M7 88V76H90V88ZM23 57H90V64H23ZM38 41H90V48H38ZM52 25H90V32H52Z" stroke-width="2.5"/>
        <path fill="#ffad2b" d="M5 23L23 6 41 23H30V40H16V23Z" stroke="#854328"/>
      </g>
      <symbol id="art-up" viewBox="0 0 100 100"><use href="#stair"/></symbol>
      <symbol id="art-down" viewBox="0 0 100 100"><use href="#stair" transform="translate(0 100) scale(1 -1)"/></symbol>
      <symbol id="art-heart" viewBox="0 0 100 100">
        <path fill="url(#scarlet)" stroke="#a53957" stroke-width="5" d="M50 89C-28 46 20 -13 50 26C80 -13 128 46 50 89Z"/>
        <path fill="none" stroke="white" stroke-linecap="round" stroke-width="7" d="M21 39Q22 29 31 28"/>
      </symbol>
      <symbol id="art-sword" viewBox="0 0 100 100">
        <g stroke="#454364" stroke-linejoin="round" stroke-width="5">
          <path fill="#b56a37" d="M7 83L37 51 49 63 17 94Z"/>
          <path fill="url(#steel)" d="M26 56L70 11 94 6 89 30 44 74Z"/>
          <path fill="#689fd2" stroke="none" d="M38 62L89 11 86 29 44 70Z"/>
          <path fill="url(#gilt)" d="M12 43L21 38 62 79 56 88Z"/>
          <circle fill="#ff7762" cx="36" cy="64" r="9"/>
        </g>
      </symbol>
      <symbol id="art-shield" viewBox="0 0 100 100">
        <path fill="url(#gilt)" stroke="#524069" stroke-width="5" d="M50 5Q67 18 89 19Q89 74 50 94Q11 74 11 19Q33 18 50 5Z"/>
        <path fill="#398ae2" stroke="#514873" stroke-width="3.5" d="M50 20L76 29Q73 66 50 78Q27 66 24 29Z"/>
        <path fill="#8be1ff" d="M50 22V76Q30 64 26 30Z"/>
      </symbol>
    </defs>
  </svg>
</template>

<style scoped>
.red{--rim:#a2294a;--mid:#ff425e;--lit:#ffaca2}
.blue{--rim:#2353a7;--mid:#36b6ff;--lit:#a5f4ff}
.yellow{--rim:#a3541b;--mid:#ffca20;--lit:#fff993}
</style>
