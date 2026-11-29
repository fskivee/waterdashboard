// Status presentation: the single source of the French labels, colours and order
// shared by the map, the legend and the counts. The counts themselves come from the
// pipeline (index.summary and each body's distribution).
import type { GroundwaterBodyEntry, StationCounts, StationEntry, StatusClass } from './data/contract'
import { formatMonthFr, formatPercentileFr } from './format'

/** What a Station dot shows: its Status class, or one of the two greys. */
export type StatusCategory = StatusClass | 'insufficientHistory' | 'stale'

/** What a Groundwater body area shows: its Status class, or grey for insufficient data. */
export type BodyStatusCategory = StatusClass | 'insufficientData'

export interface StatusCategoryPresentation<C extends string = StatusCategory> {
  category: C
  label: string
  /** Dot fill on the map and swatch in the legend. */
  color: string
  /** Swatch opacity; Stale dots keep their class colour at the Stale opacity. */
  opacity: number
}

const GREY = '#7b8794'

/** Diverging red (less water) -> beige -> blue (more water). */
const STATUS_CLASSES: readonly StatusCategoryPresentation<StatusClass>[] = [
  { category: 'veryLow', label: 'Très bas', color: '#b2182b', opacity: 1 },
  { category: 'low', label: 'Bas', color: '#ef8a62', opacity: 1 },
  { category: 'normal', label: 'Normal', color: '#e8d8a8', opacity: 1 },
  { category: 'high', label: 'Haut', color: '#67a9cf', opacity: 1 },
  { category: 'veryHigh', label: 'Très haut', color: '#2166ac', opacity: 1 },
]

/** The Station categories in display order: the five classes, then the greys. */
export const STATUS_CATEGORIES: readonly StatusCategoryPresentation[] = [
  ...STATUS_CLASSES,
  { category: 'insufficientHistory', label: 'Historique insuffisant', color: GREY, opacity: 1 },
  { category: 'stale', label: 'Obsolète', color: GREY, opacity: 0.35 },
]

/** The Groundwater body categories in display order. */
export const BODY_STATUS_CATEGORIES: readonly StatusCategoryPresentation<BodyStatusCategory>[] = [
  ...STATUS_CLASSES,
  { category: 'insufficientData', label: 'Données insuffisantes', color: GREY, opacity: 1 },
]

const PRESENTATION = Object.fromEntries(STATUS_CATEGORIES.map((p) => [p.category, p])) as Record<
  StatusCategory,
  StatusCategoryPresentation
>
const BODY_PRESENTATION = Object.fromEntries(BODY_STATUS_CATEGORIES.map((p) => [p.category, p])) as Record<
  BodyStatusCategory,
  StatusCategoryPresentation<BodyStatusCategory>
>

/** Minimum number of earlier years for a Station Status (ADR 0001). */
const MIN_REFERENCE_YEARS = 8
/** Minimum number of usable Stations for a Groundwater body Status (ADR 0001). */
const MIN_USABLE_STATIONS = 3

/** A Station dot on the map: its Status colour, faded when the Station is Stale. */
export function stationDotStyle(station: StationEntry): { color: string; opacity: number } {
  return {
    color: PRESENTATION[station.status.class].color,
    opacity: station.stale ? PRESENTATION.stale.opacity : 1,
  }
}

export function presentation(category: StatusCategory): StatusCategoryPresentation {
  return PRESENTATION[category]
}

export function bodyPresentation(category: BodyStatusCategory): StatusCategoryPresentation<BodyStatusCategory> {
  return BODY_PRESENTATION[category]
}

/** "Bas · février 2026", or "Historique insuffisant (6 ans sur 8 requis)". */
export function describeStatus(station: StationEntry): string {
  const { status } = station
  if (status.class === 'insufficientHistory') {
    return `${PRESENTATION.insufficientHistory.label} (${status.yearsAvailable} ans sur ${MIN_REFERENCE_YEARS} requis)`
  }
  return `${PRESENTATION[status.class].label} · ${formatMonthFr(status.assessedMonth)}`
}

/** "Bas · centile médian 13,3", or "Données insuffisantes (2 stations utilisables sur 3 requises)". */
export function describeBodyStatus(body: GroundwaterBodyEntry): string {
  const { status } = body
  if (status.class === 'insufficientData') {
    const stations = status.usableStations <= 1 ? 'station utilisable' : 'stations utilisables'
    return `${BODY_PRESENTATION.insufficientData.label} (${status.usableStations} ${stations} sur ${MIN_USABLE_STATIONS} requises)`
  }
  return `${BODY_PRESENTATION[status.class].label} · centile médian ${formatPercentileFr(status.medianPercentile)}`
}

/** "12 normal, 5 bas, 2 très bas": the non-empty categories, largest first. */
export function describeDistribution(distribution: StationCounts): string {
  return STATUS_CATEGORIES.map(({ category, label }) => ({ count: distribution[category], label }))
    .filter(({ count }) => count > 0)
    // Stable sort: equal counts keep the display order.
    .sort((a, b) => b.count - a.count)
    .map(({ count, label }) => `${count} ${label.toLowerCase()}`)
    .join(', ')
}
