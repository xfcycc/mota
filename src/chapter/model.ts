import type { Battle, BattleRecord } from './combat'
import type { RoyalCut } from '../battle/royal'
import type { RelicId } from './relics'
import type { Site } from './content/tower'
import { sites } from './content/tower'

export type Job = 0 | 1 | 2 | 3
export const heroineName = '夏弥'
export const signatureLimit = 12

/** 拜师和改名共用署名规则，留空时保留本局姓名。 */
export function signName(g:Run, input:string) {
  g.name=input.trim().slice(0,signatureLimit) || g.name
}
export type ExtraSkill = 'F'|'G'|'H'|'I'|'U'|'V'
export type Skill = 'A' | 'B' | 'C' | 'D' | 'E' | 'X' | 'Y' | ExtraSkill
export type SpellPath = 'missile' | 'meteor'
export type KeyColor = 'yellow' | 'blue' | 'red'
export const slots = ['主手', '头部', '防具', '鞋子', '饰品', '法宝'] as const
export type Slot = typeof slots[number] | '第二主手'
export function wearSlots(job:Job|null):Slot[] {
  return job===0 ? ['主手','第二主手',...slots.slice(1)] : [...slots]
}
export const attributeKeys=['max','atk','mag','def'] as const
export type AttributeKey=typeof attributeKeys[number]
export type Allocation=Record<AttributeKey,number>
export const emptyAllocation=():Allocation=>({max:0,atk:0,mag:0,def:0})
export interface Stats {
  max: number
  atk: number
  mag: number
  def: number
  speed: number
  crit: number
  critDmg: number
  dodge: number
  block: number
  pen: number
}

export type Preset = (Skill | null)[]
export interface Run {
  version: 2
  seed: number
  name: string
  job: Job | null
  preference: Job | null
  scene: string
  pos: number
  // 居民离岗时，玩家可能正站在他原来的格子。只记录当前离岗的居民。
  strolling?: string
  hp: number
  gold: number
  gear: string[]
  equipped: Partial<Record<Slot, string>>
  bag: Record<string, number>
  bought: Record<string, number>
  growth: Record<string, Partial<Stats>>
  presets: Preset[]
  preset: number
  spellPaths?: SpellPath[]
  learned: Partial<Record<Skill, number>>
  points: number
  passiveLevel: number
  classDone: boolean
  prepared: string
  // 本局场景变化。分开记录发现、调查和移除，避免读回旧档提前显露密室。
  flags: Record<string, boolean>
  removed: Record<string, boolean>
  visited: string[]
  storyLog: string[]
  arrivals: Record<string, number>
  walked: Record<string, number[]>
  marks: Record<string, string>
  relics: RelicId[]
  /** 旧档中已经揭示的词条和未选完的那一轮仍按原池还原。 */
  legacyPool: { scenes:string[]; round?:number } | null
  singleAffixScenes: string[]
  storedCharge: number
  battle?: Battle
  records: BattleRecord[]
  /** 王座战果已提交，下一幕尚未播完。跨血线击杀时可与战后对白同时待播。 */
  pendingCut?: RoyalCut
  /** 战后对白中的当前句，包含场首旁白。 */
  pendingLine?: number
  pending: string
  lastMessage: string
  victory: boolean
  steps: number
  kills: number
  experience: number
  allocation: Allocation
  income: number
}

/** 独立于本局和四个读档位置的本机见闻。 */
export interface Collection {
  relics: RelicId[]
  enemies: string[]
  secrets: string[]
  gear: string[]
  events: string[]
  seen: string[]
  people: string[]
  stories: string[]
}
export interface Preferences {
  quick: boolean
  danger: boolean
  music: boolean
  musicVolume: number
  voice: boolean
  voiceVolume: number
  speed: number
  labels: boolean
  campLabels?: boolean
}

export function remember<T extends string>(list: T[], value: T) {
  if (!list.includes(value)) list.push(value)
}
export const owns = (g: Run, id: string) => Object.values(g.equipped).includes(id)
export const taken = (g: Run, key: string) => !!g.removed[sites[key].id]
export const remove = (g: Run, s: Site) => { g.removed[s.id] = true }
export const has = (g: Run, id: string) => (g.bag[id] ?? 0) > 0
export const awaitingLetter = (g:Run) => g.job!==null && !has(g,'letter') && !has(g,'writ')
export function give(g: Run, id: string, n = 1) {
  g.bag[id] = (g.bag[id] ?? 0) + n
}
export function earn(g: Run, amount: number) {
  g.gold += amount
  g.income += amount
}

export function freshRun(): Run {
  return {
    version: 2, seed: crypto.getRandomValues(new Uint32Array(1))[0], name: heroineName, job: null, preference:null,
    scene: 'hall', pos: 40, hp: 0, gold: 0, gear: [], equipped: {}, bag: {},
    bought: {}, growth: {}, presets: [], preset: 0, learned: {}, points: 0, passiveLevel: 1,
    classDone: false, prepared: '', flags: { ranks:true, fixedBottles:true, twoBanks:true }, removed: {},
    visited: ['hall'], storyLog:[], arrivals: {}, walked: { hall: [40] }, marks: {}, relics: [], legacyPool:null, singleAffixScenes:[], storedCharge: 0,
    records: [], pending: '', lastMessage: '贝蒂在柜台边朝你招了招手。',
    victory: false, steps: 0, kills: 0, experience: 0, allocation: emptyAllocation(), income: 0,
  }
}

/** 以本局与对象编号派生独立序列。交互顺序不能改变其他对象的结果。 */
export function streamSeed(seed: number, id: string) {
  let x = seed ^ 0x9747b28c
  for (const char of id) x = Math.imul(x ^ char.charCodeAt(0), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  return (x ^ (x >>> 15)) >>> 0
}
export function sample(states: number[], lane = 0) {
  const next = (Math.imul(states[lane], 1664525) + 1013904223) >>> 0
  states[lane] = next
  return next / 4294967296
}
