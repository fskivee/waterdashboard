import type { IsoDate, YearMonth } from './data/contract'

const longDateFr = new Intl.DateTimeFormat('fr-BE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "2026-03-11" -> "11 mars 2026", independent of the viewer's time zone. */
export function formatDateFr(isoDate: IsoDate): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return longDateFr.format(new Date(Date.UTC(year, month - 1, day)))
}

const monthFr = new Intl.DateTimeFormat('fr-BE', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "2026-02" -> "février 2026". */
export function formatMonthFr(yearMonth: YearMonth): string {
  const [year, month] = yearMonth.split('-').map(Number)
  return monthFr.format(new Date(Date.UTC(year, month - 1, 1)))
}

const percentileFr = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 1 })

/** 13.3 -> "13,3", 25 -> "25". */
export function formatPercentileFr(percentile: number): string {
  return percentileFr.format(percentile)
}

const areaFr = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 1 })

/** 524 -> "524 km²", 1660 -> "1 660 km²". */
export function formatAreaKm2(areaKm2: number): string {
  return `${areaFr.format(areaKm2)} km²`
}

// Millimetres are the precision SPW measures to.
const metresFr = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 3 })

/** 76.6 -> "76,6", 359.13 -> "359,13". */
export function formatMetresFr(metres: number): string {
  return metresFr.format(metres)
}
