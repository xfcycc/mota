import { lowerBottles } from './lowerBottles'
import { upperBottles } from './upperBottles'

/** 独立地图资源。只记录位置和剂量，能否靠近完全取决于当时的通路。 */
export type BottlePlacement = [column:number, row:number, life:number]
export const bottlePlacements:Record<string,BottlePlacement[]>={...lowerBottles,...upperBottles}
