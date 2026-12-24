import { lowerRanks } from './lowerRanks'
import { upperRanks } from './upperRanks'

export type Family = 'moss'|'bat'|'bone'|'dog'|'fire'|'guard'|'golem'
export type Role = 'sentry'|'chief'
export type Deployment = [code:string, column:number, row:number, family:Family, rank?:Role|'light']

export const ranks:Record<string,Deployment[]>={ ...lowerRanks,...upperRanks }
export const chiefSites=new Set(['f5.W','f7.F','f8.W'])
export const chiefTitles:Record<string,string>={
  f2:'北闸督军', f3:'双灯监守', f4:'王库典狱长', f6:'铁轨巡察长', f9:'断旗统领',
}
export const floorHints:Record<string,string>={
  f2:'西营的两瓶药隔着一道岗哨。可以先取外侧那瓶，再决定是否深入。',
  f3:'三路任选一条，击败双灯监守。黄门侧梯能绕过楼上的重甲卫兵。',
  f4:'先取南厅链甲，再挑战王库典狱长。红钥匙可以等货梯通车再拿。',
  f5:'穿过箭阵击败乙。东垛能绕开西侧射线，旗官会强化守将。',
  f6:'顺着运货单往上查。西边有血瓶，东边有武器，铁轨巡察长挡着出口。',
  f7:'绕开双犬夹击，击败炉心。配电杆和第一把蓝钥匙就在北边。',
  f8:'丙把守北梯，旗官为他加防。西边展柜里的断剑可留到回程。',
  f9:'军线通向断旗统领。西路有黄钥匙，中路有箭阵，东路有赤晶。',
}
export const units:Record<Family,[string,string]>={
  moss:['苔泥','苔泥怪'], bat:['蝙蝠','灰翼蝙蝠'], bone:['骸兵','骸骨士兵'],
  dog:['猎犬','魔焰猎犬'], fire:['魂火','游荡魂火'], guard:['甲卫','王城甲卫'], golem:['魔像','熔炉魔像'],
}
