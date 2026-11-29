import { lazy, Suspense } from 'react'
import type { DashboardIndex } from '../data/contract'
import { formatDateFr } from '../format'

// MapLibre is heavy; keep it out of the first chunk.
const StationMap = lazy(() => import('../components/StationMap'))

export default function OverviewPage({ index }: { index: DashboardIndex }) {
  return (
    <main className="overview">
      <p className="overview-summary">
        <strong>Données au {formatDateFr(index.asOf)}</strong>
        {' · '}
        {index.stations.length} stations
      </p>
      <div className="overview-map">
        <Suspense fallback={<p className="map-loading">Chargement de la carte…</p>}>
          <StationMap stations={index.stations} />
        </Suspense>
      </div>
    </main>
  )
}
