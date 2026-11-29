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
})
