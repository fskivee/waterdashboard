import { STATUS_CATEGORIES } from '../status'
import StatusSwatch from './StatusSwatch'

export default function StatusLegend() {
  return (
    <ul className="status-legend" aria-label="Légende">
      {STATUS_CATEGORIES.map(({ category, label }) => (
        <li key={category}>
          <StatusSwatch category={category} />
          {label}
        </li>
      ))}
    </ul>
  )
}
