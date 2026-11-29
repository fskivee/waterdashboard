// Seam C: the Station page, rendered by the app from contract-valid fixture JSON.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import indexFixture from './fixtures/index.json'
import pz1095 from './fixtures/stations/PZ1095.json'
import pz9003 from './fixtures/stations/PZ9003.json'

// The chart canvas needs a real browser; it isn't unit-tested. The stand-in shows
// what it was asked to draw.
vi.mock('../components/SeriesChart', () => ({
  default: ({ quantity, values }: { quantity: string; values: number[] }) => (
    <div data-testid="series-chart">
      {quantity}: {values.length} valeurs, dernière {values[values.length - 1]}
    </div>
  ),
}))

const DETAILS: Record<string, unknown> = { PZ1095: pz1095, PZ9003: pz9003 }

function serveFixtures(detailStatus = 200) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith('data/index.json')) return new Response(JSON.stringify(indexFixture))
    const code = /data\/stations\/(PZ\d+)\.json$/.exec(url)?.[1]
    if (code && DETAILS[code] && detailStatus === 200) return new Response(JSON.stringify(DETAILS[code]))
    return new Response('', { status: code ? detailStatus : 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function openAt(hash: string) {
  window.location.hash = hash
  render(<App />)
}

async function wellDetail(term: string) {
  const facts = await screen.findByRole('list', { name: 'Caractéristiques de l’ouvrage' })
  return within(facts).getByText(term, { exact: true }).nextElementSibling?.textContent
}

describe('Station page', () => {
  beforeEach(() => {
    serveFixtures()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    window.location.hash = ''
  })

  it('opens directly from its shareable URL', async () => {
    openAt('#/stations/PZ1095')
    expect(await screen.findByRole('heading', { name: 'BEAUBAN' })).toBeInTheDocument()
    expect(screen.getByText('Station', { exact: true })).toBeInTheDocument()
  })

  it('lists the well details with French labels', async () => {
    openAt('#/stations/PZ1095')
    expect(await wellDetail('Code de la station')).toBe('PZ1095')
    expect(await wellDetail('Nom')).toBe('BEAUBAN')
    expect(await wellDetail('Code de l’ouvrage')).toBe('67/7/6/003')
    expect(await wellDetail('Commune')).toBe('Florenville')
    expect(await wellDetail('Ancienne commune')).toBe('Florenville')
    expect(await wellDetail('Nature de l’ouvrage')).toBe('PUITS FORE')
    expect(await wellDetail('Profondeur de l’ouvrage')).toBe('76,6 m')
    expect(await wellDetail('Crépine')).toBe('de 38 à 76,6 m de profondeur')
    expect(await wellDetail('Altitude du sol')).toBe('359,13 m')
    expect(await wellDetail('Altitude du repère de mesure')).toBe('359,7 m')
    expect(await wellDetail('Réseau de la directive-cadre sur l’eau')).toBe('Oui')
    expect(await wellDetail('Mode de relevé')).toBe('automatique avec télétransmission des données')
  })

  it('charts the full Series as Depth to water by default', async () => {
    openAt('#/stations/PZ1095')
    expect(await screen.findByTestId('series-chart')).toHaveTextContent(
      'depthToWater: 49 valeurs, dernière 39.11',
    )
    expect(screen.getByRole('radio', { name: 'Profondeur de la nappe' })).toBeChecked()
    expect(screen.getByText(/axe inversé : plus il y a d’eau, plus la courbe est haute/)).toBeInTheDocument()
  })

  it('switches the chart to Groundwater level, the ground elevation minus the depth', async () => {
    openAt('#/stations/PZ1095')
    await userEvent.click(await screen.findByRole('radio', { name: 'Niveau piézométrique' }))
    // 359.13 m of ground elevation - 39.11 m of Depth to water.
    expect(screen.getByTestId('series-chart')).toHaveTextContent(
      'groundwaterLevel: 49 valeurs, dernière 320.02',
    )
    expect(screen.getByText(/altitude du sol moins la profondeur/)).toBeInTheDocument()
  })

  it('offers no Groundwater level for a Station without ground elevation', async () => {
    openAt('#/stations/PZ9003')
    expect(await screen.findByTestId('series-chart')).toHaveTextContent(/^depthToWater/)
    expect(screen.queryByRole('radio', { name: 'Niveau piézométrique' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(await wellDetail('Altitude du sol')).toBe('Non renseignée')
    expect(await wellDetail('Crépine')).toBe('à partir de 15 m de profondeur')
    expect(await wellDetail('Réseau de la directive-cadre sur l’eau')).toBe('Non')
  })

  it('says so when the code matches no Station', async () => {
    openAt('#/stations/PZ9002')
    expect(await screen.findByText(/Aucune station ne porte le code PZ9002/)).toBeInTheDocument()
  })

  it('says so in French when the Station detail cannot be loaded', async () => {
    serveFixtures(500)
    openAt('#/stations/PZ1095')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Impossible de charger les mesures de cette station/,
    )
  })
})
