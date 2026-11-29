import type { BodyCounts, StationCounts } from '../data/contract'
import { BODY_STATUS_CATEGORIES, STATUS_CATEGORIES } from '../status'
import StatusSwatch from './StatusSwatch'

/** The overview's Station counts per category, as the pipeline computed them. */
export function StationStatusCounts({ counts }: { counts: StationCounts }) {
  return (
    <ul className="status-counts" aria-label="Stations par état">
      {STATUS_CATEGORIES.map(({ category, label }) => (
        <li key={category}>
          <StatusSwatch category={category} />
          <data value={counts[category]}>{counts[category]}</data>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  )
}

/** The overview's Groundwater body counts per class, as the pipeline computed them. */
export function BodyStatusCounts({ counts }: { counts: BodyCounts }) {
  return (
    <ul className="status-counts" aria-label="Masses d’eau par état">
      {BODY_STATUS_CATEGORIES.map(({ category, label }) => (
        <li key={category}>
          <StatusSwatch category={category} area />
          <data value={counts[category]}>{counts[category]}</data>
          <span>{label}</span>
        </li>
      ))}
    </ul>
  )
}
