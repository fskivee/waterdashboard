// The two quantities a Series can be drawn as. Depth to water and Groundwater level run in
// opposite directions: a larger depth means less water, a higher level more.

export type SeriesQuantity = 'depthToWater' | 'groundwaterLevel'

export interface SeriesQuantityPresentation {
  /** Toggle and tooltip label. */
  label: string
  /** Value axis name. */
  axisName: string
  /** Inverted axis, so more water is always higher on the chart. */
  inverted: boolean
  /** What the viewer is looking at, under the toggle. */
  hint: string
}

export const SERIES_QUANTITIES: Record<SeriesQuantity, SeriesQuantityPresentation> = {
  depthToWater: {
    label: 'Profondeur de la nappe',
    axisName: 'Profondeur (m sous le sol)',
    inverted: true,
    hint: 'Profondeur sous le sol, axe inversé : plus il y a d’eau, plus la courbe est haute.',
  },
  groundwaterLevel: {
    label: 'Niveau piézométrique',
    axisName: 'Niveau piézométrique (m)',
    inverted: false,
    hint: 'Altitude de la nappe au-dessus du niveau de la mer : altitude du sol moins la profondeur.',
  },
}

/** Groundwater level = ground elevation - Depth to water, in metres, to the millimetre. */
export function groundwaterLevelM(groundElevationM: number, depthToWaterM: number[]): number[] {
  return depthToWaterM.map((depthM) => Math.round((groundElevationM - depthM) * 1000) / 1000)
}
