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
    expect(await screen.findByTestId('station-map')).toHaveTextContent('3 stations')
  })

  it('explains every Status colour in the legend, in order', async () => {
    render(<App />)
    const legend = await screen.findByRole('list', { name: 'Légende' })
    expect(within(legend).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Très bas',
      'Bas',
      'Normal',
      'Haut',
      'Très haut',
      'Historique insuffisant',
      'Obsolète',
    ])
  })

  it('counts the Stations per Status class, Stale Stations apart', async () => {
    render(<App />)
    const counts = await screen.findByRole('list', { name: 'Stations par état' })
    const countOf = (label: string) =>
      within(counts).getByText(label).closest('li')?.querySelector('data')?.textContent
    // PZ1095 is low; PZ1220 is very high but Stale; PZ9003 has 6 earlier years.
    expect(countOf('Très bas')).toBe('0')
    expect(countOf('Bas')).toBe('1')
    expect(countOf('Très haut')).toBe('0')
    expect(countOf('Historique insuffisant')).toBe('1')
    expect(countOf('Obsolète')).toBe('1')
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
