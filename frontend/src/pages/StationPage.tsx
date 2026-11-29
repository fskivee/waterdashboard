import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useStationDetail } from '../data/client'
import type { DashboardIndex, IsoDate, StationDetail } from '../data/contract'
import { formatMetresFr } from '../format'
import { groundwaterLevelM, SERIES_QUANTITIES, type SeriesQuantity } from '../series'

// ECharts is heavy; keep it out of the first chunk.
const SeriesChart = lazy(() => import('../components/SeriesChart'))

const NOT_GIVEN = 'Non renseignée'

const metresOrNotGiven = (metres: number | null) =>
  metres === null ? NOT_GIVEN : `${formatMetresFr(metres)} m`

/** The registry knows one end of the screen without the other for a few wells. */
function screenInterval({ screenTopDepthM: top, screenBottomDepthM: bottom }: StationDetail): string {
  if (top !== null && bottom !== null) {
    return `de ${formatMetresFr(top)} à ${formatMetresFr(bottom)} m de profondeur`
  }
  if (top !== null) return `à partir de ${formatMetresFr(top)} m de profondeur`
  if (bottom !== null) return `jusqu’à ${formatMetresFr(bottom)} m de profondeur`
  return NOT_GIVEN
}

function euDirectiveNetwork({ euDirectiveNetwork }: StationDetail): string {
  if (euDirectiveNetwork === null) return 'Non renseigné'
  return euDirectiveNetwork ? 'Oui' : 'Non'
}

function WellDetails({ detail }: { detail: StationDetail }) {
  const facts: [string, string][] = [
    ['Code de la station', detail.code],
    ['Nom', detail.name],
    ['Code de l’ouvrage', detail.wellCode],
    ['Commune', detail.commune],
    ['Ancienne commune', detail.formerCommune],
    ['Nature de l’ouvrage', detail.nature],
    ['Profondeur de l’ouvrage', metresOrNotGiven(detail.wellDepthM)],
    ['Crépine', screenInterval(detail)],
    ['Altitude du sol', metresOrNotGiven(detail.groundElevationM)],
    ['Altitude du repère de mesure', metresOrNotGiven(detail.referenceElevationM)],
    ['Réseau de la directive-cadre sur l’eau', euDirectiveNetwork(detail)],
    ['Mode de relevé', detail.readingMethod],
  ]
  return (
    <ul className="facts" aria-label="Caractéristiques de l’ouvrage">
      {facts.map(([term, value]) => (
        <li key={term}>
          <span>{term}</span>
          <span>{value}</span>
        </li>
      ))}
    </ul>
  )
}

function SeriesSection({ detail, asOf }: { detail: StationDetail; asOf: IsoDate }) {
  const { groundElevationM, series } = detail
  const [quantity, setQuantity] = useState<SeriesQuantity>('depthToWater')
  const groundwaterLevel = useMemo(
    () => (groundElevationM === null ? null : groundwaterLevelM(groundElevationM, series.depthToWaterM)),
    [groundElevationM, series.depthToWaterM],
  )
  // Without a ground elevation there is no Groundwater level to show.
  const shown: SeriesQuantity = groundwaterLevel ? quantity : 'depthToWater'

  return (
    <>
      {groundwaterLevel && (
        <div className="quantity-toggle" role="radiogroup" aria-label="Grandeur affichée">
          {(['depthToWater', 'groundwaterLevel'] as const).map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="quantity"
                value={option}
                checked={shown === option}
                onChange={() => setQuantity(option)}
              />
              {SERIES_QUANTITIES[option].label}
            </label>
          ))}
        </div>
      )}
      <p className="muted chart-hint">
        {SERIES_QUANTITIES[shown].hint}{' '}
        Faites défiler ou pincez pour zoomer, glissez pour vous déplacer.
      </p>
      <div className="series-chart-frame">
        <Suspense fallback={<p className="map-loading">Chargement du graphique…</p>}>
          <SeriesChart
            dates={series.dates}
            values={groundwaterLevel && shown === 'groundwaterLevel' ? groundwaterLevel : series.depthToWaterM}
            quantity={shown}
            asOf={asOf}
          />
        </Suspense>
      </div>
    </>
  )
}

function StationDetailSections({ code, asOf }: { code: string; asOf: IsoDate }) {
  const state = useStationDetail(code)
  if (state.kind === 'loading') return <p>Chargement des mesures…</p>
  if (state.kind === 'error') {
    return <p role="alert">Impossible de charger les mesures de cette station.</p>
  }
  return (
    <>
      <h3>Chronique</h3>
      <SeriesSection key={code} detail={state.detail} asOf={asOf} />
      <h3>Caractéristiques de l’ouvrage</h3>
      <WellDetails detail={state.detail} />
    </>
  )
}

export default function StationPage({ index }: { index: DashboardIndex }) {
  const { code } = useParams()
  const station = index.stations.find((s) => s.code === code)

  return (
    <main className="page">
      <p>
        <Link to="/">← Vue d’ensemble</Link>
      </p>
      {station ? (
        <>
          <p className="page-kicker">Station</p>
          <h2>{station.name}</h2>
          <p className="muted">
            {station.code} · {station.commune}
          </p>
          <StationDetailSections code={station.code} asOf={index.asOf} />
        </>
      ) : (
        <p>Aucune station ne porte le code {code}.</p>
      )}
    </main>
  )
}
