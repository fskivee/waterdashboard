// Seam C: render the app from contract-valid fixture JSON and check what the viewer reads.
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import indexFixture from './fixtures/index.json'

// The map canvas needs WebGL, which jsdom lacks; it isn't unit-tested.
vi.mock('../components/OverviewMap', () => ({
  default: ({
    stations,
    groundwaterBodies,
    formation,
  }: {
    stations: unknown[]
    groundwaterBodies: unknown[]
    formation: string | null
  }) => (
    <div data-testid="overview-map">
      {stations.length} stations, {groundwaterBodies.length} masses d’eau, formation :{' '}
      {formation ?? 'toutes'}
    </div>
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

  it('draws one dot per Station and every Groundwater body', async () => {
    render(<App />)
    expect(await screen.findByTestId('overview-map')).toHaveTextContent('3 stations, 3 masses d’eau')
  })

  it('draws the bodies of every Formation by default', async () => {
    render(<App />)
    const filter = await screen.findByRole('combobox', { name: 'Formation' })
    expect(filter).toHaveDisplayValue('Toutes')
    expect(within(filter).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Toutes',
      'Formations du Secondaire Jurassique',
      'Sables du Tertiaire et Dépôts du Quaternaire',
    ])
    expect(screen.getByTestId('overview-map')).toHaveTextContent('formation : toutes')
  })

  it('limits the bodies drawn to the chosen Formation', async () => {
    render(<App />)
    const filter = await screen.findByRole('combobox', { name: 'Formation' })
    await userEvent.selectOptions(filter, 'Formations du Secondaire Jurassique')
    expect(screen.getByTestId('overview-map')).toHaveTextContent(
      'formation : Formations du Secondaire Jurassique',
    )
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
      'Données insuffisantes (masse d’eau)',
    ])
  })

  it('counts the Groundwater bodies per Status class', async () => {
    render(<App />)
    const counts = await screen.findByRole('list', { name: 'Masses d’eau par état' })
    const countOf = (label: string) =>
      within(counts).getByText(label).closest('li')?.querySelector('data')?.textContent
    // No fixture body has 3 usable Stations.
    expect(countOf('Normal')).toBe('0')
    expect(countOf('Données insuffisantes')).toBe('3')
  })

  it('shows the counts the pipeline computed, without recounting the Stations', async () => {
    const summary = {
      ...indexFixture.summary,
      bodyCounts: { ...indexFixture.summary.bodyCounts, veryLow: 2, insufficientData: 1 },
    }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...indexFixture, summary }))))
    render(<App />)
    const counts = await screen.findByRole('list', { name: 'Masses d’eau par état' })
    expect(within(counts).getByText('Très bas').closest('li')?.querySelector('data')).toHaveTextContent('2')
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

  it('loads without fetching any Station detail', async () => {
    render(<App />)
    await screen.findByTestId('overview-map')
    const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url))
    expect(urls.some((url) => url.endsWith('data/index.json'))).toBe(true)
    expect(urls.filter((url) => url.includes('/stations/'))).toEqual([])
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
