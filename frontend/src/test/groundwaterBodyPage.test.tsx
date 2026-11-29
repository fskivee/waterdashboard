// Seam C: the Groundwater body page, rendered by the app from contract-valid fixture JSON.
import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import indexFixture from './fixtures/index.json'

// The map canvas needs WebGL, which jsdom lacks; it isn't unit-tested.
vi.mock('../components/GroundwaterBodyMap', () => ({
  default: ({ code }: { code: string }) => <div data-testid="body-map">{code}</div>,
}))

function openAt(hash: string) {
  window.location.hash = hash
  render(<App />)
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

  it('lists its Stations, each linking to its page', async () => {
    openAt('#/masses-d-eau/BERWM092')
    const stations = await screen.findByRole('list', { name: 'Stations de la masse d’eau' })
    const links = within(stations).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['BEAUBAN', '#/stations/PZ1095'],
      ['HISTORIQUE COURT', '#/stations/PZ9003'],
    ])
    expect(within(stations).getByText('Bas · février 2026')).toBeInTheDocument()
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
    expect(screen.queryByRole('list', { name: 'Stations de la masse d’eau' })).not.toBeInTheDocument()
  })

  it('says so when the code matches no body', async () => {
    openAt('#/masses-d-eau/BERWX999')
    expect(await screen.findByText(/Aucune masse d’eau souterraine ne porte le code BERWX999/)).toBeInTheDocument()
  })
})
