// Seam C: the text shown when hovering a Station on the map, from fixture Stations.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StationTooltip from '../components/StationTooltip'
import type { DashboardIndex } from '../data/contract'
import indexFixture from './fixtures/index.json'

const stations = (indexFixture as DashboardIndex).stations
const station = (code: string) => stations.find((s) => s.code === code)!

describe('Station tooltip', () => {
  it('shows the name, code, Status with its month, and last measurement date', () => {
    render(<StationTooltip station={station('PZ1095')} />)
    expect(screen.getByText('BEAUBAN')).toBeInTheDocument()
    expect(screen.getByText('PZ1095')).toBeInTheDocument()
    expect(screen.getByText('Bas · février 2026')).toBeInTheDocument()
    expect(screen.getByText('Dernière mesure le 11 mars 2026')).toBeInTheDocument()
  })

  it('says how many earlier years a Station with insufficient history has', () => {
    render(<StationTooltip station={station('PZ9003')} />)
    expect(screen.getByText('Historique insuffisant (6 ans sur 8 requis)')).toBeInTheDocument()
  })

  it('keeps the last Status of a Stale Station and marks it as obsolete', () => {
    render(<StationTooltip station={station('PZ1220')} />)
    expect(screen.getByText('Très haut · décembre 2025')).toBeInTheDocument()
    expect(screen.getByText('Obsolète')).toBeInTheDocument()
    expect(screen.getByText('Dernière mesure le 31 décembre 2025')).toBeInTheDocument()
  })
})
