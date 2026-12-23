<script lang="ts">
// 24 像素方格，共用金属、布料和轮廓色，A–E 随钥匙、宝石和门的种类变化。
const colors:Record<string,string>={
  k:'#332b50',n:'#344978',m:'#5f7eb1',b:'#91b7df',a:'#cae6ff',w:'#fffef3',
  t:'#a74d27',o:'#ed8727',y:'#ffbf31',Y:'#fff389',
  p:'#a62b54',r:'#ed3a49',R:'#ff8392',P:'#ffc3c5',v:'#724195',V:'#bd82ed',
  g:'#168269',G:'#4bc865',l:'#96eb58',L:'#e1ff92',s:'#312c562b'
}
const gold={A:'#88401b',B:'#db7615',C:'#ffb811',D:'#ffdf42',E:'#fff7a9'}
const blue={A:'#293b8e',B:'#2c66df',C:'#29a7ff',D:'#5bddff',E:'#c3f6ff'}
const red={A:'#86234d',B:'#d91f50',C:'#ff4350',D:'#ff8082',E:'#ffd1c2'}

const art:Record<string,string>={
  tower:`
           kk
           krrkk
           krrrrrkk
           krrrkk
           krkk
          kyok
         kabbbk
        kawbbmmk
       kawbbbmmnk
      kkkkkkkkkkkk
      kwawyyowwwk
kkk kkkwakyykawkkk kkk
kwk kwkwawkkwawkak kawk
kwwwwwkaawwwwwakwwwwwak
 kkkkkkwwwwwwwbkkkkkkk
  kwwbkwwkkkkabkwwbk
  kwkbkwknnnnkakakbk
  kwkbkwknnnnkakakbk
  kwabkwknnnnkakabbk
 kkkkkkkkkkkkkkkkkkkk
 kyYYYYYYYYYYYYYYYYok
 kkkkkkkkkkkkkkkkkkkk`,
  save:`
 kkkkkkkkkkkkkkkk
kbbkwwwwwwwwkbbbk
kbakwwwwwkkwkbbbmk
kbakwwwwwkkwkbbmmmk
kbakwwwwwkkwkbbmmmk
kbakwwwwwwwwkbbmmmk
kbakkkkkkkkkkbbmmmk
kbaaaaaaaaaabbbmmmk
kbbbbbbbbbbbbbbmmmk
kbbkkkkkkkkkkkkmmmk
kbbkwwwwwwwwwwkmmmk
kbbkwmmmmmmmmwkmmmk
kbbkwwwwwwwwwwkmmmk
kbbkwmmmmmmmmwkmmmk
kbbkwwwwwwwwwwkmmmk
kmmkwwwwwwwwwwkmmmk
 kkkkkkkkkkkkkkkkk`,
  flag:`
  kk
 kYYk
 kyk kkkkkkk
  koRRRRrrrkk    k
  korrrrrrrrrkkkkrk
  korrrrYrrrrrrrrrk
  korrrYYYrrrrrrrpk
  korrrrYrrrrrrpppk
  kopppprrrrppppppk
  kokkkkpppppppkkk
  kok   kkkkkkk
  kok
  kok
  kok
  kok
  kok
  kkk`,
  chat:`
   kkkkkkkkkkkkk
 kkwwwwwwwwwwwwwkk
 kbbbbbbbbbbbbbbbk
kbbbbbbbbbbbbbbbmmk
kbbbbbbbbbbbbbbbmmk
kbbbwwbbbwwbbbwwmmk
kbbbwwbbbwwbbbwwmmk
kbbbbbbbbbbbbbbbmmk
kbbbbbbbbbbbbbbbmmk
 kmmmmmmmmmmmmmmmk
  kkkkmmmkkkkkkkk
     kmmk
     kmk
     kk`,
  H:`
     kkkkkkk
    kRRrrrrrk
   kRrrpppprrk
  krrpkkkkyyok
  krpk  kmYYYmkk
 kppk  kawwyybaak
 kkk  kawwwyybbaak
    kkaawawYYbbmmk   k
    kawaaaYywYmmmnk kwk
    kmbYYYYYYYYyyok kwak
    kyyokkkkkkkkkkk kwak
    kmakkkkwwkkkwwk kwbk
    kbakkkkaakkkabk kwbk
   krkmnkkkkkkkkkk  kwbk
  kRrrkkmmmmmnnkk  kkwbk
 krprrRrrrYYYppkkkkYkyok
 krpkaakppoypkammbkyYYyk
krrkawbbkbaabkmbmkkakkk
krpkbammkmaaamkkkkyok
kpppknmkkyyyooknkkk
kppkkbbbkknkkbbbk
kkk kawaakkkkabbmk
  sknnnnksssknnnnks
  sssssssssssssssss`,
  s:`
             kkkkk
      kkk   klllGk
     kllGk klLggk
     kgGlGkGGkkk
      kkggGgk
        kkgkkk
      kkLLlllGkk
     kLLllllllGGk
    klwwwllllllGGk
   klwwllllllGllGGk
   klwlllGllGGGllGk
  klllGkkGGGGkkGGGGk
  klGGGkkGGGGkkGGGGk
 kllGGGkkGGGGkkGGGlGk
 kGGGRRGlGkkGGlRRGGGk
 kGllGGGGGGGGGGGGlGgk
 kgGllGGGGGGGGGGlGggk
 skggGGGGGGGGGGGgggks
 sskkggggggggggggkkss
   sskkkkkkkkkkkkss`,
  g:`
        kkkkkkk
      kkwwwwwwakk
     kwwwwwwwwwaak
    kwwwwwwwwwwwaak
    kwwwwwaaawwwaak
    kwkkkkwwwkkkkaak
    kakrrkkwkkrrkbak
    kakprkkwkkrpkbak
    kaakkkwkkwkkkbk
     kkawwawawabbk
       kwkwkwkwkk
   kkkkkbaaaaabkk
  kmaamkkrRRrrprrk  kk
  kbamkakkrrppkmmkkyYok
  kmmkkwwaaaawkmmkkkyk
   kakkknnnnnkkbkkkyyyk
  kwaakawwwwakkkawkyyok
  kawkkknnnnnkkkaakyokk
   kkkmmyyyymmkkykkayak
     kakkkkkkakktkkbmbk
    kawk    kawkkkwbmbwk
  skwaaksssskbaakskbbbk
  skkkksssssskkkksskkks`,
  X:`
  kk       kk       kk
  kyk     kYyk     kyk
  kYykk  kYyyok  kkYyk
   kYyykkYyRryykkYyyk
   kyoYYYyrPprYYYYyok
    koyyyyyrryyyyyok
   kkttYYYYYYYYYYttkk
  kVvvvkkkkkkkkkkvvVVk
 kVvvnkkkkkkkkkkkknvvVk
 kVvnkRRkkkkkkkkRRknvVk
kvvnkkkYRrkkkkrRYkkknvvk
kvvnkkkkYYrkkryYkkkknvvk
kvvnvkkkkkkkkkkkkkkvnvvk
 kVvvnkkwkkkkkkwkknvvVk
  kVVvkwwwwwwwwwwkvVVk
   krpkkkkkkkkkkkkprk
  kRrykVVkyYYykVVkyrRk
 kRrrybvvvkyykvvvbyrrrk
 krpyybbvvvkkvvvbbyyprk
krpoookkyYYYyyyokkyooprk
kppkkkVvkkyyykkvVvkkkppk
kkkssknnnkkkkkknnnksskkk
   sskkkksssssskkkkss`,
  k:`
           AAAAAA
         AAEDDDDDAA
        AEDDDCCCCBBA
        ADDCCAAAACBA
       AEDDCA    ACBA
       AEDDCA    ACBA
       ADDDCA    ACBA
       ADDCCBAAAACBBA
       ACDCCCBBBBBBA
      AEDDCCCCCCBBA
     AEDDCAAAAAAAA
    AEDDCA
   AEDDCCA
  AEDDCCCBA
 AEDDCAACBBA
ADDCCA  ABBBA
ADCCCBA  AAA
ACCACCBA
 ABBAABA
  AA  A
    ssssssssssss`,
  r:`
       AA
      AEDA
     ADDDCA
    AEwDDCCA
   AEwwDDDCCA
  ADwEEDDDCCBA
 ADwEEEDDDCCBBA
ADDDDDDDDDCCBBBA
ACCCCDEEEECCCCBA
 ABCCCCDDCCCCBA
  ABCCCCDCCCBA
   ABCCCDCCBA
    ABCCDCBA
     ABCDBA
      ABBA
       AA
   ssssssssss`,
  h:`
    kkkkkk
    kYyoAk
    kyyotk
   kwwwaabk
   kmmabbmk
    kwabmk
   kwwwwabk
  kwwaaawaak
 kwwaaaaaabbk
 kwawwwaaRRpk
kwwwwRRRRRrrpk
kwwRwrrrRrrrpk
kwRrrrrrrrrrpk
kaRrrrrrrrprpk
 kRrrrrrrpppk
 karrRrrrpppk
  kbbbbbbmmk
   kkkkkkkk
 ssssssssssss`,
  Y:`
        kkkkkkkk
      kkDEEEEEDDkk
    kkDDDDDDDDDDCDkk
   kDDCCBAAAAAABCCDDk
  kEDCBAADDDDCCCAABCDk
  kDCBAEDDCCDCCDCCABAk
 kEDBADDCDCCDCCDCCCABAk
 kDCAEDBBDCCBCCDCCBBAAk
 kDCADDBBDCCBCCDCCBBABk
 kDCAEDBBDCCBCCDCCBBABk
 kDCAEDDDDDDEDDDCCCCABk
 kDCAAAAADDEEDDAAAAAABk
 kDCABBBADkkkkDABBBBABk
 kDCADDBADkkkkDACCBBABk
 kDCADDBADDkkDDACCBBABk
 kDCADDBADDkkDDACCBBABk
 kDCADDBADkkkkDACCBBABk
 kDCADDBADDDDDDACCBBABk
 kDCADDDDAAAAAACCCCCABk
 kDCABBBBBBBBBBBBBBBABk
 kDCADDBBDCCBCCDCCBBABk
 kDCADDBBDCCBCCDCCBBABk
kEEEDCCCCCCCCCCCCCCCBBBk
kkkkkkkkkkkkkkkkkkkkkkkk`,
  '>':`
     kk
    kllk
   klLGlk
  klLLGGlk
 klLLLLGGGk
kkkkklGkkkkk
    klGk     kkkkkkkk
    klGk    kaaaaaaabk
    kggk    kmmmmmmmnk
     kk  kkkwaaaaaaabk
        kwwwwwwaaaaabk
        kmmmmmmmmmmmnk
     kkkwaaaaaaaaaaabk
    kwwwwwwwwwaaaaaabk
    kmmmmmmmmmmmmmmmnk
 kkkwaaaaaaaaaaaaaaabk
kwwwwwwwwwwwwwawaaaabk
kmmmmmmmmmmmmmmmmmmmnk
kkkkkkkkkkkkkkkkkkkkkk`,
  '<':`
     kk
    kRrk
    kRrk
    kRrk
kkkkkRrkkkkk
 kRRRRrrrpk
  kRRRrrpk   kkkkkkkk
   kRRrpk   knnnnnnnnk
    krpk    kkkkkkkkkk
     kk  kkkbmmmmmmmnk
        kbbbbbmmmmmmnk
        knnnnnnnnnnnnk
     kkkabbbbbbbbbbbmk
    kaaaaaaaaaabbbbbmk
    kmmmmmmmmmmmmmmmnk
 kkkwaaaaaaaaaaaaaaabk
kwwwwwwwwwwwwwawaaaabk
kmmmmmmmmmmmmmmmmmmmnk
kkkkkkkkkkkkkkkkkkkkkk`,
  T:`
      t
     tyr
     tyrr  t
    trYYrt rt
 r  trYwYrtrt
trt trYwYyrrt
trrtrYwwwYrrt
tryyrYwwwYyrt
 tryYYwwwYyrt
  trYwwwwYrt
   trYYYryt
  kkkkkkkkkk
  kYyyyyyyok
   koottook
    kymmyk
    ktmmok
    kymmyk
     kyyk
      kk`,
  heart:`
   kkkk      kkkk
  kRrrrkk  kkrrrrk
 kRPPPRrrkkrRRRrrrk
kRPPrrrRrrrRrrrrrrpk
kRPRrrrrrrrrrrrrrrpk
kRPrrrrrrrrrrrrrrppk
kRrrrrrrrrrrrrrrrppk
 krrrrrrrrrrrrrrppk
 krrrrrrrrrrrrrpppk
  krrrrrrrrrrrpppk
   krrrrrrrrrpppk
    krrrrrrrpppk
     krrrrrpppk
      krrrpppk
       krpppk
        kppk
         kk`,
  sword:`
                 kkk
               kkwak
              kwwabk
             kwwabmk
            kwwabmk
           kwwabmk
          kwwabmk
         kwwabmk
   kk   kwwabmk
  kYyk kwwabmk
  koyykwwabmk
   koyyyabmk
    koyyymk
   krpkoyyk
  krpk koyyk
 krpk   koyk
kyyk     kk
kyok
 kk`,
  shield:`
         kk
       kkaakk
    kkkawwwabkkk
kkkkawwwwwwaabbbkkkk
kwwwwaaaaaaaabbbbbmk
kwanknnnnnnnnnnkmbmk
kwankaaaaaaaaabknbmk
kwankaaaaaaabbbknbmk
kwankaaaaaabbbbknbmk
kbankaaabbbbbbbknbmk
 kbnkaabbbbbbbknbmk
 kbnkbbbbbbbbbknbmk
  kmnkbbbbbbbknmmk
   kmnkbbbbbknmmk
    kmnkkbkknmmk
     kmnnnnnmmk
      kkmmmmkk
        kmmk
         kk`
}
const base:Record<string,string>={b:'r',u:'k',c:'k',B:'Y',R:'Y'}
</script>
<script setup lang="ts">
import { ref, watchEffect } from 'vue'

const props=defineProps<{kind:string}>()
const canvas=ref<HTMLCanvasElement>()

// 共用轮廓的道具只换色，楼梯分别绘制以保持上下行箭头清晰。
watchEffect(()=>{
  const ctx=canvas.value?.getContext('2d')
  if(!ctx) return
  const kind=props.kind
  const rows=art[base[kind]??kind]?.split('\n').filter(Boolean)??[]
  const palette:Record<string,string>={...colors,...('buB'.includes(kind)?blue:'rcR'.includes(kind)?red:gold)}
  const left=Math.floor((24-Math.max(0,...rows.map(row=>row.length)))/2)
  const top=Math.floor((24-rows.length)/2)
  ctx.clearRect(0,0,24,24)
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c===' ') return
    ctx.fillStyle=palette[c]
    ctx.fillRect(left+x,top+y,1,1)
  }))
})
</script>
<template><canvas ref="canvas" width="24" height="24" class="sprite" aria-hidden="true" style="image-rendering:pixelated"/></template>
