// Seam C: the text shown when hovering a Groundwater body on the map.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import GroundwaterBodyTooltip from '../components/GroundwaterBodyTooltip'
import type { DashboardIndex } from '../data/contract'
import indexFixture from './fixtures/index.json'

const bodies = (indexFixture as DashboardIndex).groundwaterBodies

describe('Groundwater body tooltip', () => {
  it('shows the name and code', () => {
    render(<GroundwaterBodyTooltip body={bodies.find((b) => b.code === 'BERWE061')!} />)
    expect(screen.getByText('Sables du Thanétien des Flandres')).toBeInTheDocument()
    expect(screen.getByText('BERWE061')).toBeInTheDocument()
  })

  it('shows the Status, or why there is none', () => {
    render(<GroundwaterBodyTooltip body={bodies.find((b) => b.code === 'BERWE061')!} />)
    expect(screen.getByText('Données insuffisantes (0 station utilisable sur 3 requises)')).toBeInTheDocument()
  })

  it('shows the class and median percentile of a rated body', () => {
    const body = { ...bodies[0], status: { class: 'veryLow' as const, medianPercentile: 7.1 } }
    render(<GroundwaterBodyTooltip body={body} />)
    expect(screen.getByText('Très bas · centile médian 7,1')).toBeInTheDocument()
  })
})
