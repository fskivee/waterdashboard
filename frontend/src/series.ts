// The two quantities a Series can be drawn as. Depth to water and Groundwater level run in
// opposite directions: a larger depth means less water, a higher level more.

export type SeriesQuantity = 'depthToWater' | 'groundwaterLevel'

export const SERIES_QUANTITY_LABELS: Record<SeriesQuantity, string> = {
  depthToWater: 'Profondeur de la nappe',
  groundwaterLevel: 'Niveau piézométrique',
}

/** Groundwater level = ground elevation - Depth to water, in metres, to the millimetre. */
export function groundwaterLevelM(groundElevationM: number, depthToWaterM: number[]): number[] {
  return depthToWaterM.map((depthM) => Math.round((groundElevationM - depthM) * 1000) / 1000)
}
