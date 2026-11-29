import { lazy, Suspense, useMemo, useState } from 'react'
import { BodyStatusCounts, StationStatusCounts } from '../components/StatusCounts'
import StatusLegend from '../components/StatusLegend'
import type { DashboardIndex } from '../data/contract'
import { formatDateFr } from '../format'

// MapLibre is heavy; keep it out of the first chunk.
const OverviewMap = lazy(() => import('../components/OverviewMap'))

/** The filter's value for "every Formation". */
const ALL_FORMATIONS = ''

export default function OverviewPage({ index }: { index: DashboardIndex }) {
  const formations = useMemo(
    () => [...new Set(index.groundwaterBodies.map((b) => b.formation))].sort((a, b) => a.localeCompare(b, 'fr')),
    [index.groundwaterBodies],
  )
  // Stacked bodies hide each other; picking one Formation separates them.
  const [formation, setFormation] = useState(ALL_FORMATIONS)

  return (
    <main className="overview">
      <div className="overview-summary">
        <p>
          <strong>Données au {formatDateFr(index.asOf)}</strong>
          {' · '}
          {index.stations.length} stations
        </p>
        <StationStatusCounts counts={index.summary.stationCounts} />
        <p>{index.groundwaterBodies.length} masses d’eau</p>
        <BodyStatusCounts counts={index.summary.bodyCounts} />
        <label className="formation-filter">
          Formation
          <select value={formation} onChange={(event) => setFormation(event.target.value)}>
            <option value={ALL_FORMATIONS}>Toutes</option>
            {formations.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="overview-map">
        <Suspense fallback={<p className="map-loading">Chargement de la carte…</p>}>
          <OverviewMap
            stations={index.stations}
            groundwaterBodies={index.groundwaterBodies}
            formation={formation === ALL_FORMATIONS ? null : formation}
          />
        </Suspense>
        <div className="overview-legend">
          <StatusLegend />
        </div>
      </div>
    </main>
  )
}
