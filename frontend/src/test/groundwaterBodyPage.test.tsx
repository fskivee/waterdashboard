// Seam C: the Groundwater body page, rendered by the app from contract-valid fixture JSON.
import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import type { DashboardIndex } from '../data/contract'
import indexFixture from './fixtures/index.json'

// The map canvas needs WebGL, which jsdom lacks; it isn't unit-tested.
vi.mock('../components/GroundwaterBodyMap', () => ({
  default: ({ body }: { body: { code: string } }) => <div data-testid="body-map">{body.code}</div>,
}))

function openAt(hash: string) {
  window.location.hash = hash
  render(<App />)
}

/** The fixture with BERWM092 rated by the pipeline, as a body with 3 usable Stations would be. */
function serveWithRatedBody() {
  const index = structuredClone(indexFixture) as DashboardIndex
  const body = index.groundwaterBodies.find((b) => b.code === 'BERWM092')!
  body.status = { class: 'low', medianPercentile: 13.3 }
  body.distribution = { ...body.distribution, normal: 12, low: 5, veryLow: 2, insufficientHistory: 0 }
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(index))))
}

describe('Groundwater body page', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(indexFixture))))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    window.location.hash = ''
  })

  it('opens directly from its URL and shows the official description', async () => {
    openAt('#/masses-d-eau/BERWM092')
    expect(
      await screen.findByRole('heading', { name: 'Lias inférieur (Sinémurien) - district de la Meuse' }),
    ).toBeInTheDocument()
    const facts = screen.getByRole('list', { name: 'Description' })
    const fact = (term: string) => within(facts).getByText(term).nextElementSibling?.textContent
    expect(fact('Code')).toBe('BERWM092')
    expect(fact('Formation')).toBe('Formations du Secondaire Jurassique')
    expect(fact('District hydrographique')).toBe('Meuse')
    expect(fact('Superficie')).toBe('524 km²')
  })

  it('links to the SPW description sheet', async () => {
    openAt('#/masses-d-eau/BERWM092')
    expect(await screen.findByRole('link', { name: /Fiche descriptive/ })).toHaveAttribute(
      'href',
      'https://environnement.wallonie.be/files/eDocs%20Environnement/Milieux/Eau/DirectiveCadreEau/Data-EDL/FichesMassesEau/FichesMESo/RWM092.pdf',
    )
  })

  it('tables its Stations with Status, percentile, last measurement and Stale flag', async () => {
    openAt('#/masses-d-eau/BERWM092')
    const table = await screen.findByRole('table', { name: 'Stations de la masse d’eau' })
    const links = within(table).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['BEAUBAN', '#/stations/PZ1095'],
      ['HISTORIQUE COURT', '#/stations/PZ9003'],
    ])
    const cells = (name: string) =>
      within(within(table).getByRole('rowheader', { name: new RegExp(name) }).closest('tr')!)
        .getAllByRole('cell')
        .map((cell) => cell.textContent?.trim())
    expect(cells('BEAUBAN')).toEqual(['Bas', '12,5', '11 mars 2026', 'Non'])
    expect(cells('HISTORIQUE COURT')).toEqual(['Historique insuffisant', '—', '5 mars 2026', 'Non'])
  })

  it('flags a Stale Station in the table', async () => {
    openAt('#/masses-d-eau/BERWE061')
    const table = await screen.findByRole('table', { name: 'Stations de la masse d’eau' })
    const row = within(table).getByRole('rowheader', { name: /FORAGE F4 HERINNES/ }).closest('tr')!
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent?.trim())).toEqual([
      'Très haut',
      '100',
      '31 décembre 2025',
      'Oui',
    ])
  })

  it('shows "données insuffisantes" when fewer than 3 Stations are usable', async () => {
    openAt('#/masses-d-eau/BERWM092')
    expect(await screen.findByText('Données insuffisantes')).toBeInTheDocument()
    const status = screen.getByRole('list', { name: 'État de la masse d’eau' })
    const fact = (term: string) => within(status).getByText(term).nextElementSibling?.textContent
    expect(fact('Stations utilisables')).toBe('1 sur 3 requises')
    expect(fact('Répartition des stations')).toBe('1 bas, 1 historique insuffisant')
  })

  it('shows the Status, median percentile and class distribution', async () => {
    serveWithRatedBody()
    openAt('#/masses-d-eau/BERWM092')
    expect(await screen.findByText('Bas', { selector: 'strong' })).toBeInTheDocument()
    const status = screen.getByRole('list', { name: 'État de la masse d’eau' })
    const fact = (term: string) => within(status).getByText(term).nextElementSibling?.textContent
    expect(fact('Centile médian')).toBe('13,3')
    expect(fact('Répartition des stations')).toBe('12 normal, 5 bas, 2 très bas')
  })

  it('highlights the body on a small map', async () => {
    openAt('#/masses-d-eau/BERWM092')
    expect(await screen.findByTestId('body-map')).toHaveTextContent('BERWM092')
  })

  it('explains why a body has no Stations', async () => {
    openAt('#/masses-d-eau/BERWM094')
    expect(
      await screen.findByText(/Aucune station du réseau piézométrique ne mesure cette masse d’eau/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Stations de la masse d’eau' })).not.toBeInTheDocument()
    expect(screen.queryByText('Répartition des stations')).not.toBeInTheDocument()
  })

  it('says so when the code matches no body', async () => {
    openAt('#/masses-d-eau/BERWX999')
    expect(await screen.findByText(/Aucune masse d’eau souterraine ne porte le code BERWX999/)).toBeInTheDocument()
  })
})
