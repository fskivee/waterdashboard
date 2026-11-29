import { lazy, Suspense } from 'react'
import { Link, useParams } from 'react-router'
import type { DashboardIndex } from '../data/contract'
import { formatAreaKm2 } from '../format'
import { stationPath } from '../routes'
import { describeStatus, presentation } from '../status'

// MapLibre is heavy; keep it out of the first chunk.
const GroundwaterBodyMap = lazy(() => import('../components/GroundwaterBodyMap'))

export default function GroundwaterBodyPage({ index }: { index: DashboardIndex }) {
  const { code } = useParams()
  const body = index.groundwaterBodies.find((b) => b.code === code)

  if (!body) {
    return (
      <main className="page">
        <p>
          <Link to="/">← Vue d’ensemble</Link>
        </p>
        <p>Aucune masse d’eau souterraine ne porte le code {code}.</p>
      </main>
    )
  }

  const stationCodes = new Set(body.stationCodes)
  const stations = index.stations.filter((s) => stationCodes.has(s.code))

  return (
    <main className="page">
      <p>
        <Link to="/">← Vue d’ensemble</Link>
      </p>
      <p className="page-kicker">Masse d’eau souterraine</p>
      <h2>{body.name}</h2>
      <div className="page-columns">
        <div>
          <ul className="facts" aria-label="Description">
            <li>
              <span>Code</span>
              <span>{body.code}</span>
            </li>
            <li>
              <span>Formation</span>
              <span>{body.formation}</span>
            </li>
            <li>
              <span>District hydrographique</span>
              <span>{body.district}</span>
            </li>
            <li>
              <span>Superficie</span>
              <span>{formatAreaKm2(body.areaKm2)}</span>
            </li>
          </ul>
          <p>
            <a href={body.descriptionUrl} target="_blank" rel="noreferrer">
              Fiche descriptive de la masse d’eau (SPW, PDF)
            </a>
          </p>

          <h3>Stations</h3>
          {stations.length === 0 ? (
            <p>
              Aucune station du réseau piézométrique ne mesure cette masse d’eau : son état ne peut
              pas être évalué.
            </p>
          ) : (
            <ul className="body-stations" aria-label="Stations de la masse d’eau">
              {stations.map((station) => (
                <li key={station.code}>
                  <Link to={stationPath(station.code)}>{station.name}</Link>
                  <span className="muted">
                    {station.code} · {station.commune}
                  </span>
                  <span>
                    {describeStatus(station)}
                    {station.stale && <> · {presentation('stale').label}</>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="body-map">
          <Suspense fallback={<p className="map-loading">Chargement de la carte…</p>}>
            <GroundwaterBodyMap code={body.code} stations={stations} />
          </Suspense>
        </div>
      </div>
    </main>
  )
}
