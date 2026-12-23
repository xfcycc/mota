<template>
<svg class="landscape" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="sky-blue" x2="0" y2="1">
      <stop stop-color="#57c1f8"/><stop offset=".44" stop-color="#9ee5ff"/>
      <stop offset=".77" stop-color="#fffbdf"/><stop offset="1" stop-color="#fff0ce"/>
    </linearGradient>
    <radialGradient id="sky-sun">
      <stop stop-color="#fffde2" stop-opacity=".94"/><stop offset="1" stop-color="#fffdda" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sky-cloud" x2=".08" y2="1">
      <stop stop-color="#fffef3"/><stop offset=".5" stop-color="#fff"/>
      <stop offset="1" stop-color="#c9edff"/>
    </linearGradient>
    <linearGradient id="sky-haze" x2="0" y2="1">
      <stop stop-color="#a2def8"/><stop offset="1" stop-color="#f4fbff"/>
    </linearGradient>
    <linearGradient id="sky-turf" x2=".18" y2="1">
      <stop stop-color="#e4fa83"/><stop offset=".33" stop-color="#a8e866"/>
      <stop offset=".77" stop-color="#58c685"/><stop offset="1" stop-color="#2baa8f"/>
    </linearGradient>
    <linearGradient id="sky-hedge" x2=".2" y2="1">
      <stop stop-color="#b5ee59"/><stop offset=".57" stop-color="#62ce77"/><stop offset="1" stop-color="#209882"/>
    </linearGradient>
    <linearGradient id="sky-rock" x2=".2" y2=".95">
      <stop stop-color="#d1a583"/><stop offset=".42" stop-color="#998793"/><stop offset="1" stop-color="#767bb1"/>
    </linearGradient>
    <linearGradient id="sky-falls" x2="0" y2="1">
      <stop stop-color="#83fbff"/><stop offset=".34" stop-color="#55c5f3"/>
      <stop offset=".8" stop-color="#9deeff" stop-opacity=".7"/><stop offset="1" stop-color="#e3ffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="sky-stone">
      <stop stop-color="#ffe4ac"/><stop offset=".24" stop-color="#fffce3"/>
      <stop offset=".68" stop-color="#fff3ce"/><stop offset=".7" stop-color="#e0c4b0"/><stop offset="1" stop-color="#bdacc1"/>
    </linearGradient>
    <linearGradient id="sky-roof" x2=".72" y2=".33">
      <stop stop-color="#92f0ff"/><stop offset=".62" stop-color="#3faff2"/><stop offset="1" stop-color="#4976cd"/>
    </linearGradient>
    <g id="sky-wisp">
      <path fill="url(#sky-cloud)" d="M0 82Q16 75 56 73Q66 51 90 58C91 31 118 23 136 33C160-15 237-6 242 47Q277 34 291 69Q328 67 362 77Q280 95 0 82Z"/>
      <path fill="#e0f5ff" d="M83 81Q96 66 123 69Q143 45 168 56C197 45 216 62 216 69Q240 59 257 76L303 81Q182 90 83 81Z"/>
      <ellipse cx="66" cy="96" rx="47" ry="3" fill="white"/>
    </g>
    <path id="sky-bird" fill="#418fc0" d="M-19-7Q-6-8 0 0Q7-9 20-8Q8-4 2 5Q0 8-3 4Q-8-4-19-7"/>
    <path id="sky-star" fill="#fffef6" d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12"/>
    <g id="sky-bush">
      <path fill="url(#sky-hedge)" d="M-38 11C-47 1-37-14-27-13Q-27-27-10-26C-1-44 23-37 23-20Q37-20 36-5C45-3 44 8 35 13Q-3 23-38 11Z"/>
      <path fill="#dfff7d" d="M-31-12Q-26-15-27-15Q-24-28-10-26C-3-40 13-39 20-29Q4-36-4-20Q-19-23-24-12ZM7-18Q14-25 21-18Q14-19 7-18"/>
      <path fill="#279e73" opacity=".57" d="M-38 11Q-28 0-16 4Q-5-9 6 1Q18-11 28-4Q36-5 40 0Q45 13 29 15Q-11 23-38 11"/>
      <path fill="#d7f478" d="M-21-4Q-20-12-12-8Q-13-3-21-4M14-7Q18-14 23-11Q22-5 14-7"/>
    </g>
    <g id="sky-flower">
      <path fill="currentColor" d="M-4-5C-12-17 5-23 5-8C16-17 23-1 9 1C24 9 8 20 3 8C2 24-15 17-7 6C-24 12-21-9-4-5Z"/>
      <circle r="5.7" fill="#ffa838"/><circle cx="-1" cy="-1.5" r="4.2" fill="#ffe14d"/>
    </g>
    <g id="sky-cliff">
      <path fill="url(#sky-rock)" d="M23 7Q27 44 47 55L60 85L88 97L97 121Q106 133 116 128L128 151Q142 160 152 149L171 125L198 118L221 90L229 68L252 58L276 10Z"/>
      <path fill="#736ba0" opacity=".7" d="M55 39L81 68L88 97L60 85L47 55L25 16L268 12L252 58L229 68L221 90L198 118L171 125L152 149L148 126L161 86L169 62L122 48L89 58Z"/>
      <path fill="#e3b581" d="M31 25L49 56L65 65L56 34ZM88 45L101 95L115 108L108 68L124 49ZM119 80L128 123L137 137L137 110Z"/>
      <path fill="#b89a98" d="M139 45L157 76L148 95L133 56ZM202 59L191 95L198 88L215 53ZM249 31L243 51L224 59L234 32Z"/>
      <path fill="#508977" d="M27 7L267 6Q265 39 245 37Q237 57 215 46Q198 58 190 60Q178 89 163 62Q128 74 118 54Q109 66 100 56Q78 64 69 45Q42 50 27 7"/>
      <path fill="url(#sky-turf)" d="M18 14C11-1 64-18 138-17C208-18 286-6 280 14Q279 30 255 29Q242 48 224 40Q217 53 188 44Q167 63 149 51Q132 62 115 43C110 55 97 59 94 46Q72 53 58 35Q48 42 40 32Q26 33 18 14Z"/>
      <path fill="#f2fc95" d="M18 12Q26-8 91-12Q48-5 31 11Q46 8 55 18Q69 12 98 25Q58 20 48 27Q24 19 18 12ZM175 24Q202 13 221 17Q241 6 269 8Q245 9 232 24Q219 18 175 24"/>
      <path fill="#269d84" d="M87 41Q81 55 92 79Q83 68 83 53Q75 51 79 45Q81 39 87 41M148 45Q153 70 143 86Q149 69 141 52ZM221 39Q215 57 221 71L215 65Q209 49 221 39"/>
      <path fill="#74ce79" d="M85 64Q73 66 73 56Q81 54 85 64M146 72Q148 62 156 65Q157 72 146 72M216 59Q206 58 207 49Q216 49 216 59"/>
    </g>
    <g id="sky-spire">
      <rect x="-25" y="1" width="50" height="100" rx="4" fill="url(#sky-stone)"/>
      <path fill="#b08e9c" d="M-25 0H25V15Q-9 20-25 11Z"/>
      <path fill="#48629a" d="M-8 44V29Q-2 17 4 29V44Z"/>
      <path fill="#88d2ed" d="M-6 42V32Q-2 26 0 34V42Z"/>
      <path fill="#dfbba4" d="M-19 22H-12V26H-19ZM7 49H17V53H7ZM12 42H19V46H12ZM-20 58H-10V62H-20Z"/>
      <path fill="#ffd68b" d="M-30 0H30V8Q6 14-30 8Z"/>
      <path fill="#445fb4" d="M-35 3Q-12-24-2-71H2Q15-21 35 3Q21 11-35 7Z"/>
      <path fill="url(#sky-roof)" d="M-35 3Q-13-22-2-71H2Q14-21 35 3Q-3 9-35 3Z"/>
      <path fill="#b9f6ff" d="M-25-1Q-10-22-3-54Q-5-21-17-1Z"/>
      <path fill="none" stroke="#396fd5" stroke-width="2" d="M-11-39Q0-36 12-39M-20-19Q0-14 21-19"/>
      <path stroke="#d39051" stroke-width="3" d="M0-65V-94"/>
      <path fill="#f44e62" d="M1-94Q11-101 21-96Q28-92 42-97L33-87L42-80Q31-75 20-80Q10-84 1-78Z"/>
      <path fill="#ffaf71" d="M1-94Q11-101 21-96Q28-92 42-97Q35-90 23-92Q11-95 1-90Z"/>
      <circle cy="-96" r="4.8" fill="#ffd652"/><circle cx="-1" cy="-97" r="2.6" fill="#fff7a4"/>
    </g>
    <g id="sky-sprig">
      <path d="M0 0Q-28-77-77-81Q-66-32 0 0Q-42-85-17-121Q10-73 0 0Q2-60 52-76Q51-33 0 0" fill="url(#sky-hedge)"/>
      <path d="M-74-78Q-35-61-8-10Q-31-66-74-78M-17-115Q-33-68-3-17Q-25-75-17-115M48-71Q16-51 5-11Q23-48 48-71" fill="#d6fa70"/>
    </g>
  </defs>

  <svg viewBox="0 0 1600 960" width="100%" height="100%" preserveAspectRatio="none">
    <path fill="url(#sky-blue)" d="M0 0H1600V960H0Z"/>
    <ellipse cx="161" cy="12" rx="525" ry="505" fill="url(#sky-sun)"/>
    <path fill="#fffde0" opacity=".15" d="M55 0H108L300 723L141 698ZM179 0H201L540 654L414 653ZM33 0H50L7 537L-100 559Z"/>
    <use href="#sky-wisp" transform="translate(-106 95) scale(.86 .72)" opacity=".8"/>
    <use href="#sky-wisp" transform="translate(1210 135) scale(1.38 1.1)"/>
    <use href="#sky-wisp" transform="translate(990 77) scale(.7 .52)" opacity=".66"/>
    <use href="#sky-wisp" transform="translate(5 251) scale(1 .88)" opacity=".62"/>
    <use href="#sky-wisp" transform="translate(1292 310) scale(.53 .42)" opacity=".65"/>
    <path fill="url(#sky-cloud)" d="M0 364Q63 360 83 421Q143 396 186 469C269 407 350 448 385 522H1258Q1325 407 1426 462Q1454 393 1517 401Q1536 320 1600 314V855H0Z"/>
    <path fill="url(#sky-haze)" opacity=".71" d="M0 467Q47 442 72 485Q117 450 140 526Q195 489 244 567H1394Q1462 481 1515 501Q1554 454 1600 484V729H0Z"/>
    <path fill="url(#sky-cloud)" d="M0 568Q33 545 70 589Q115 562 143 606Q206 539 282 586Q329 554 381 598H1237Q1307 535 1377 592Q1434 571 1475 606Q1506 560 1541 566Q1557 520 1600 509V960H0Z"/>
    <path fill="#9bdde5" d="M0 630Q45 628 100 733Q156 552 204 628L285 738Q317 614 380 652L520 783H1180L1312 661Q1354 619 1404 725Q1450 539 1503 628L1600 732V960H0Z"/>
    <path fill="#70c3cd" d="M0 732Q36 667 75 718L198 823Q249 737 309 777H1151Q1259 641 1368 785Q1435 705 1487 748Q1580 613 1600 656V960H0Z"/>
    <path fill="url(#sky-cloud)" d="M0 763Q56 682 135 761Q210 717 268 771Q296 724 353 725Q438 621 558 774H1046Q1101 634 1193 694Q1260 651 1324 755Q1381 720 1424 763Q1466 732 1513 787Q1550 710 1600 735V960H0Z"/>
    <path fill="#e5f7ff" d="M0 825Q60 772 124 822Q164 784 193 819Q260 751 358 846H1338Q1384 786 1430 836Q1477 788 1553 840L1600 824V960H0Z"/>
    <g class="sky-detail">
      <use href="#sky-bird" transform="translate(1527 281) rotate(13) scale(.81)"/>
      <use href="#sky-bird" transform="translate(1486 262) rotate(-8) scale(.53)"/>
      <use href="#sky-bird" transform="translate(1456 299) rotate(-19) scale(.4)"/>
      <use href="#sky-bird" transform="translate(101 184) rotate(17) scale(.6)"/>
      <use href="#sky-bird" transform="translate(135 167) rotate(-9) scale(.4)"/>
      <use href="#sky-star" x="1524" y="119"/>
      <use href="#sky-star" x="82" y="274"/>
      <use href="#sky-star" transform="translate(102 289) scale(.54)"/>
      <use href="#sky-star" transform="translate(1560 352) scale(.75)"/>
    </g>
  </svg>

  <!-- 城堡与树岛各自贴边缩放，超宽屏下保持建筑比例。 -->
  <svg class="sky-detail" x="-2.7%" y="20%" width="21%" height="59%" viewBox="0 0 300 470" preserveAspectRatio="xMinYMid meet">
    <use href="#sky-cliff" y="222"/>
    <use href="#sky-bush" transform="translate(44 203) scale(.74 1.26)"/>
    <use href="#sky-bush" transform="translate(219 195) scale(.87 1.2)"/>
    <use href="#sky-spire" transform="translate(143 111)"/>
    <use href="#sky-spire" transform="translate(78 151) scale(.72)"/>
    <use href="#sky-spire" transform="translate(197 153) scale(.72)"/>
    <path fill="url(#sky-stone)" d="M87 222V160H97V168H108V160H120V168H132V160H144V168H156V160H168V168H179V160H189V222Z"/>
    <path fill="#c49a84" d="M87 176H189V181H87ZM115 219V200A21 21 0 0 1 157 200V219Z"/>
    <path fill="#74507a" d="M121 219V200A15 15 0 0 1 151 200V219Z"/>
    <path d="M136 185V219M123 202H149M123 212H149" stroke="#af7379" stroke-width="3"/>
    <path d="M95 178H108V201L101 207L95 201ZM166 178H179V201L172 207L166 201Z" fill="#ee5e6f"/>
    <path d="M101 185L105 192L101 197L97 192ZM172 185L176 192L172 197L168 192Z" fill="#fff19b"/>
    <path fill="#ffde94" d="M120 218L151 218L182 235Q155 238 133 231Z"/>
    <use href="#sky-bush" transform="translate(60 215) scale(.66)"/>
    <use href="#sky-bush" transform="translate(101 222) scale(.47)"/>
    <use href="#sky-bush" transform="translate(213 224) scale(.64)"/>
    <use href="#sky-bush" transform="translate(247 217) scale(.47)"/>
    <path fill="url(#sky-falls)" d="M152 239Q154 227 195 234Q210 240 207 259Q194 319 220 465H131Q158 328 152 239Z"/>
    <path fill="none" stroke="#ecffff" stroke-linecap="round" stroke-width="5" d="M144 233Q149 226 159 233Q173 222 181 234Q200 227 207 242M162 247L159 340M178 253L178 282M197 241Q190 276 196 312M152 370L149 392M182 302L183 333M206 359L211 390"/>
    <path fill="#9adefa" d="M137 282Q145 299 138 299Q132 298 137 282M218 316Q226 333 219 333Q212 332 218 316"/>
    <use href="#sky-star" x="141" y="337"/>
    <use href="#sky-star" transform="translate(220 270) scale(.6)"/>
    <use href="#sky-flower" color="white" transform="translate(77 232) scale(.31)"/>
    <use href="#sky-flower" color="#fff689" transform="translate(124 232) scale(.22)"/>
    <use href="#sky-flower" color="#ff9f96" transform="translate(228 231) scale(.28)"/>
  </svg>

  <svg class="sky-detail" x="84%" y="36%" width="18.6%" height="43%" viewBox="0 0 300 370" preserveAspectRatio="xMaxYMid meet">
    <use href="#sky-cliff" transform="translate(294 204) scale(-.96 .87)"/>
    <path fill="#945c59" d="M120 196Q147 178 138 131L88 101L97 93Q128 114 145 111Q142 81 165 46L177 65Q154 102 165 128Q194 115 204 90L217 97Q211 121 168 147Q159 180 187 195Q165 195 159 192L152 199L143 192Z"/>
    <path fill="#d68f61" d="M128 192Q151 174 141 129L110 108L150 120Q146 75 159 70Q149 101 155 130L149 179Z"/>
    <use href="#sky-bush" transform="translate(101 97) scale(1.43 1.38)"/>
    <use href="#sky-bush" transform="translate(207 87) scale(1.39 1.44)"/>
    <use href="#sky-bush" transform="translate(150 68) scale(1.79 1.67)"/>
    <use href="#sky-bush" transform="translate(159 97) scale(1.11 .87)"/>
    <g fill="#ffb44c" stroke="#fff6a9" stroke-width="2">
      <circle cx="76" cy="86" r="6"/><circle cx="119" cy="104" r="5"/><circle cx="182" cy="92" r="6"/>
      <circle cx="136" cy="44" r="6"/><circle cx="221" cy="74" r="5"/>
    </g>
    <use href="#sky-bush" transform="translate(97 192) scale(.64)"/>
    <use href="#sky-bush" transform="translate(59 204) scale(.47)"/>
    <use href="#sky-bush" transform="translate(222 191) scale(.92)"/>
    <use href="#sky-flower" color="white" transform="translate(131 206) scale(.29)"/>
    <use href="#sky-flower" color="#ffc0ba" transform="translate(147 210) scale(.22)"/>
    <use href="#sky-flower" color="#fffbeb" transform="translate(219 211) scale(.32)"/>
    <use href="#sky-star" x="47" y="140"/>
    <use href="#sky-star" transform="translate(63 129) scale(.52)"/>
  </svg>

  <svg viewBox="0 0 1600 960" width="100%" height="100%" preserveAspectRatio="none">
    <path fill="url(#sky-turf)" d="M0 789C198 802 268 952 702 944C1134 935 1441 892 1600 800V960H0Z"/>
    <path fill="#70c86d" d="M0 858Q172 866 307 960H0ZM1240 960Q1429 926 1600 857V960Z"/>
    <path fill="#bdf17d" d="M86 844L91 826L100 844L120 833L111 850ZM1463 896L1460 886L1470 890L1479 876L1480 890Z"/>
    <path fill="#56be7d" d="M40 822L45 803L54 822L70 811L62 830ZM149 870L156 849L160 869L175 864L167 877ZM1535 860L1527 843L1541 851L1545 834L1552 853Z"/>
  </svg>
  <svg width="25%" height="23%" x="0" y="77%" viewBox="0 0 370 200" preserveAspectRatio="xMinYMax meet" color="#fffef3">
    <use href="#sky-sprig" transform="translate(21 207) scale(1.45)"/>
    <use href="#sky-sprig" transform="translate(77 217) rotate(17) scale(.94)"/>
    <use href="#sky-bush" transform="translate(180 213) scale(2.4 1.4)"/>
    <use href="#sky-flower" transform="translate(54 135) rotate(-9) scale(1.35)"/>
    <use href="#sky-flower" transform="translate(92 160) rotate(23) scale(.77)" color="#ff9c88"/>
    <use href="#sky-flower" transform="translate(145 150) scale(.6)"/>
    <use href="#sky-flower" transform="translate(215 182) scale(.47)" color="#fff185"/>
  </svg>
  <svg width="25%" height="24%" x="75%" y="76%" viewBox="0 0 370 200" preserveAspectRatio="xMaxYMax meet" color="#fffef3">
    <use href="#sky-bush" transform="translate(312 195) scale(2.4 2.1)"/>
    <use href="#sky-sprig" transform="translate(325 207) rotate(-12) scale(1.25)"/>
    <use href="#sky-sprig" transform="translate(192 219) scale(.84)"/>
    <use href="#sky-flower" transform="translate(200 153) rotate(14) scale(.71)" color="#ff9c88"/>
    <use href="#sky-flower" transform="translate(248 175) scale(1.3)"/>
    <use href="#sky-flower" transform="translate(302 127) scale(.82)"/>
    <use href="#sky-flower" transform="translate(333 146) scale(.56)" color="#ffb0a1"/>
  </svg>
</svg>
</template>

<style scoped>
@media(max-width: 1000px) {
  .sky-detail { display:none }
}
</style>
