import type { StationEntry } from '../data/contract'
import { countByCategory, STATUS_CATEGORIES } from '../status'
import StatusSwatch from './StatusSwatch'

export default function StatusCounts({ stations }: { stations: StationEntry[] }) {
  const counts = countByCategory(stations)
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
