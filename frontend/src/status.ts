// Status presentation: the single source of the French labels, colours and order
// shared by the map, the legend and the counts.
import type { StationEntry, StatusClass } from './data/contract'
import { formatMonthFr } from './format'

/** What a Station dot shows: its Status class, or one of the two greys. */
export type StatusCategory = StatusClass | 'insufficientHistory' | 'stale'

export interface StatusCategoryPresentation {
  category: StatusCategory
  label: string
  /** Dot fill on the map and swatch in the legend. */
  color: string
  /** Stale dots are faded. */
  opacity: number
}

/** Diverging red (less water) -> beige -> blue (more water), then the greys. */
export const STATUS_CATEGORIES: readonly StatusCategoryPresentation[] = [
  { category: 'veryLow', label: 'Très bas', color: '#b2182b', opacity: 1 },
  { category: 'low', label: 'Bas', color: '#ef8a62', opacity: 1 },
  { category: 'normal', label: 'Normal', color: '#e8d8a8', opacity: 1 },
  { category: 'high', label: 'Haut', color: '#67a9cf', opacity: 1 },
  { category: 'veryHigh', label: 'Très haut', color: '#2166ac', opacity: 1 },
  { category: 'insufficientHistory', label: 'Historique insuffisant', color: '#7b8794', opacity: 1 },
  { category: 'stale', label: 'Obsolète', color: '#b8c0c8', opacity: 0.5 },
]

const PRESENTATION = Object.fromEntries(STATUS_CATEGORIES.map((p) => [p.category, p])) as Record<
  StatusCategory,
  StatusCategoryPresentation
>

/** Minimum number of earlier years for a Status (ADR 0001). */
const MIN_REFERENCE_YEARS = 8

/** A Stale Station is drawn and counted as Stale, whatever its last Status. */
export function stationCategory(station: StationEntry): StatusCategory {
  return station.stale ? 'stale' : station.status.class
}

export function presentation(category: StatusCategory): StatusCategoryPresentation {
  return PRESENTATION[category]
}

/** "Bas · février 2026", or "Historique insuffisant (6 ans sur 8 requis)". */
export function describeStatus(station: StationEntry): string {
  const { status } = station
  if (status.class === 'insufficientHistory') {
    return `${PRESENTATION.insufficientHistory.label} (${status.yearsAvailable} ans sur ${MIN_REFERENCE_YEARS} requis)`
  }
  return `${PRESENTATION[status.class].label} · ${formatMonthFr(status.assessedMonth)}`
}

/** Number of Stations in each category, every category present. */
export function countByCategory(stations: StationEntry[]): Record<StatusCategory, number> {
  const counts = Object.fromEntries(STATUS_CATEGORIES.map((p) => [p.category, 0])) as Record<
    StatusCategory,
    number
  >
  for (const station of stations) counts[stationCategory(station)]++
  return counts
}
