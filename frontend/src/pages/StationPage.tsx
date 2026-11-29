import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useStationDetail } from '../data/client'
import type { DashboardIndex, StationDetail } from '../data/contract'
import { formatMetresFr } from '../format'
import { groundwaterLevelM, SERIES_QUANTITY_LABELS, type SeriesQuantity } from '../series'

// ECharts is heavy; keep it out of the first chunk.
const SeriesChart = lazy(() => import('../components/SeriesChart'))

const NOT_GIVEN = 'Non renseignée'

const metresOrNotGiven = (metres: number | null) =>
  metres === null ? NOT_GIVEN : `${formatMetresFr(metres)} m`

function screenInterval({ screenTopDepthM, screenBottomDepthM }: StationDetail): string {
  if (screenTopDepthM === null || screenBottomDepthM === null) return NOT_GIVEN
  return `de ${formatMetresFr(screenTopDepthM)} à ${formatMetresFr(screenBottomDepthM)} m de profondeur`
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

function SeriesSection({ detail }: { detail: StationDetail }) {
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
              {SERIES_QUANTITY_LABELS[option]}
            </label>
          ))}
        </div>
      )}
      <p className="muted chart-hint">
        {shown === 'depthToWater'
          ? 'Profondeur sous le sol, axe inversé : plus il y a d’eau, plus la courbe est haute.'
          : 'Altitude de la nappe au-dessus du niveau de la mer : altitude du sol moins la profondeur.'}{' '}
        Faites défiler ou pincez pour zoomer, glissez pour vous déplacer.
      </p>
      <div className="series-chart-frame">
        <Suspense fallback={<p className="map-loading">Chargement du graphique…</p>}>
          <SeriesChart
            dates={series.dates}
            values={shown === 'groundwaterLevel' && groundwaterLevel ? groundwaterLevel : series.depthToWaterM}
            quantity={shown}
          />
        </Suspense>
      </div>
    </>
  )
}

function StationDetailSections({ code }: { code: string }) {
  const state = useStationDetail(code)
  if (state.kind === 'loading') return <p>Chargement des mesures…</p>
  if (state.kind === 'error') {
    return <p role="alert">Impossible de charger les mesures de cette station.</p>
  }
  return (
    <>
      <h3>Chronique</h3>
      <SeriesSection key={code} detail={state.detail} />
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
          <StationDetailSections code={station.code} />
        </>
      ) : (
        <p>Aucune station ne porte le code {code}.</p>
      )}
    </main>
  )
}
