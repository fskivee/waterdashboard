import { lazy, Suspense } from 'react'
import { Link, useParams } from 'react-router'
import StatusSwatch from '../components/StatusSwatch'
import type { DashboardIndex } from '../data/contract'
import { formatAreaKm2, formatDateFr, formatPercentileFr } from '../format'
import { stationPath } from '../routes'
import { bodyPresentation, describeDistribution, presentation } from '../status'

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

          <h3>État</h3>
          <p className="body-status">
            <StatusSwatch category={body.status.class} area />
            <strong>{bodyPresentation(body.status.class).label}</strong>
          </p>
          <ul className="facts" aria-label="État de la masse d’eau">
            {body.status.class === 'insufficientData' ? (
              <li>
                <span>Stations utilisables</span>
                <span>{body.status.usableStations} sur 3 requises</span>
              </li>
            ) : (
              <li>
                <span>Centile médian</span>
                <span>{formatPercentileFr(body.status.medianPercentile)}</span>
              </li>
            )}
            {stations.length > 0 && (
              <li>
                <span>Répartition des stations</span>
                <span>{describeDistribution(body.distribution)}</span>
              </li>
            )}
          </ul>
          <p className="muted">
            {body.status.class === 'insufficientData'
              ? 'Il faut au moins 3 stations à jour et dotées d’un état pour évaluer la masse d’eau.'
              : 'Médiane des centiles des stations à jour et dotées d’un état. Les stations obsolètes n’y comptent pas.'}
          </p>
        </div>
        <div className="body-map">
          <Suspense fallback={<p className="map-loading">Chargement de la carte…</p>}>
            <GroundwaterBodyMap body={body} stations={stations} />
          </Suspense>
        </div>
      </div>

      <h3>Stations</h3>
      {stations.length === 0 ? (
        <p>
          Aucune station du réseau piézométrique ne mesure cette masse d’eau : son état ne peut pas
          être évalué.
        </p>
      ) : (
        <div className="table-scroll">
          <table className="body-stations" aria-label="Stations de la masse d’eau">
            <thead>
              <tr>
                <th scope="col">Station</th>
                <th scope="col">État</th>
                <th scope="col" className="numeric">Centile</th>
                <th scope="col">Dernière mesure</th>
                <th scope="col">Obsolète</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((station) => (
                <tr key={station.code}>
                  <th scope="row">
                    <Link to={stationPath(station.code)}>{station.name}</Link>
                    <span className="muted">
                      {station.code} · {station.commune}
                    </span>
                  </th>
                  <td>
                    <StatusSwatch category={station.status.class} />{' '}
                    {presentation(station.status.class).label}
                  </td>
                  <td className="numeric">
                    {station.status.class === 'insufficientHistory'
                      ? '—'
                      : formatPercentileFr(station.status.percentile)}
                  </td>
                  <td>{formatDateFr(station.lastMeasurementDate)}</td>
                  <td>{station.stale ? 'Oui' : 'Non'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
