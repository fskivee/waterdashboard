import { lazy, Suspense } from 'react'
import StatusCounts from '../components/StatusCounts'
import StatusLegend from '../components/StatusLegend'
import type { DashboardIndex } from '../data/contract'
import { formatDateFr } from '../format'

// MapLibre is heavy; keep it out of the first chunk.
const StationMap = lazy(() => import('../components/StationMap'))

export default function OverviewPage({ index }: { index: DashboardIndex }) {
  return (
    <main className="overview">
      <div className="overview-summary">
        <p>
          <strong>Données au {formatDateFr(index.asOf)}</strong>
          {' · '}
          {index.stations.length} stations
        </p>
        <StatusCounts stations={index.stations} />
      </div>
      <div className="overview-map">
        <Suspense fallback={<p className="map-loading">Chargement de la carte…</p>}>
          <StationMap stations={index.stations} />
        </Suspense>
        <div className="overview-legend">
          <StatusLegend />
        </div>
      </div>
    </main>
  )
}
