import type { GroundwaterBodyEntry } from '../data/contract'
import { describeBodyStatus } from '../status'

/** What hovering a Groundwater body on the map shows. */
export default function GroundwaterBodyTooltip({ body }: { body: GroundwaterBodyEntry }) {
  return (
    <div className="map-tooltip">
      <strong>{body.name}</strong>
      <div className="map-tooltip-muted">{body.code}</div>
      <div>{describeBodyStatus(body)}</div>
    </div>
  )
}
