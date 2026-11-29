import type { IsoDate } from './data/contract'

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
