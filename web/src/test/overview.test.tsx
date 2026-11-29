// Seam C: render the app from contract-valid fixture JSON and check what the viewer reads.
import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import indexFixture from './fixtures/index.json'

// The map canvas needs WebGL, which jsdom lacks; it isn't unit-tested.
vi.mock('../components/StationMap', () => ({
  default: ({ stations }: { stations: unknown[] }) => (
    <div data-testid="station-map">{stations.length} stations</div>
  ),
}))

describe('overview', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(indexFixture))),
    )
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the As-of date in French', async () => {
    render(<App />)
    expect(await screen.findByText(/Données au 11 mars 2026/)).toBeInTheDocument()
  })

  it('draws one dot per Station', async () => {
    render(<App />)
    expect(await screen.findByTestId('station-map')).toHaveTextContent('2 stations')
  })

  it('credits both SPW sources in the footer', async () => {
    render(<App />)
    const footer = await screen.findByRole('contentinfo')
    expect(await within(footer).findByText(/Réseau piézométrique/)).toBeInTheDocument()
    expect(within(footer).getByText(/Masses d'eau souterraine \(MESO\)/)).toBeInTheDocument()
    expect(within(footer).getByText(/CC-BY 4\.0/)).toBeInTheDocument()
  })

  it('says so in French when the data cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    render(<App />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/Impossible de charger les données/)
  })
})
