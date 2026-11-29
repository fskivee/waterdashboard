import { bodyPresentation, STATUS_CATEGORIES } from '../status'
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
      {/* Body areas share the five class colours; only their grey needs its own entry. */}
      <li>
        <StatusSwatch category="insufficientData" area />
        {bodyPresentation('insufficientData').label} (masse d’eau)
      </li>
    </ul>
  )
}
