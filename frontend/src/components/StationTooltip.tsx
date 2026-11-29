import type { StationEntry } from '../data/contract'
import { formatDateFr } from '../format'
import { describeStatus, presentation } from '../status'

/** What hovering a Station on the map shows. */
export default function StationTooltip({ station }: { station: StationEntry }) {
  return (
    <div className="station-tooltip">
      <strong>{station.name}</strong>
      <div className="station-tooltip-code">{station.code}</div>
      <div>{describeStatus(station)}</div>
      {station.stale && <div className="station-tooltip-stale">{presentation('stale').label}</div>}
      <div>Dernière mesure le {formatDateFr(station.lastMeasurementDate)}</div>
    </div>
  )
}
