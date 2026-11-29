import { useEffect, useState } from 'react'
import { SCHEMA_VERSION, type DashboardIndex, type GroundwaterBodyGeometry } from './contract'

/** Pipeline output is served next to the app, under data/. */
const INDEX_URL = `${import.meta.env.BASE_URL}data/index.json`

export async function fetchIndex(): Promise<DashboardIndex> {
  const response = await fetch(INDEX_URL)
  if (!response.ok) {
    throw new Error(`GET ${INDEX_URL}: HTTP ${response.status}`)
  }
  const index = (await response.json()) as DashboardIndex
  if (index.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `Index schema version ${index.schemaVersion}, expected ${SCHEMA_VERSION}`,
    )
  }
  return index
}

export type IndexState =
  | { kind: 'loading' }
  | { kind: 'ready'; index: DashboardIndex }
  | { kind: 'error'; error: Error }

export function useIndex(): IndexState {
  const [state, setState] = useState<IndexState>({ kind: 'loading' })
  useEffect(() => {
    let cancelled = false
    fetchIndex().then(
      (index) => !cancelled && setState({ kind: 'ready', index }),
      (error: Error) => !cancelled && setState({ kind: 'error', error }),
    )
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

const GROUNDWATER_BODY_GEOMETRY_URL = `${import.meta.env.BASE_URL}data/groundwater_bodies.geojson`

let geometryRequest: Promise<GroundwaterBodyGeometry> | undefined

/** The body areas, fetched once and shared by every map. */
export function fetchGroundwaterBodyGeometry(): Promise<GroundwaterBodyGeometry> {
  geometryRequest ??= fetch(GROUNDWATER_BODY_GEOMETRY_URL).then((response) => {
    if (!response.ok) {
      geometryRequest = undefined
      throw new Error(`GET ${GROUNDWATER_BODY_GEOMETRY_URL}: HTTP ${response.status}`)
    }
    return response.json() as Promise<GroundwaterBodyGeometry>
  })
  return geometryRequest
}

/** The body areas once loaded; undefined meanwhile, or if they can't be loaded. */
export function useGroundwaterBodyGeometry(): GroundwaterBodyGeometry | undefined {
  const [geometry, setGeometry] = useState<GroundwaterBodyGeometry>()
  useEffect(() => {
    let cancelled = false
    fetchGroundwaterBodyGeometry().then(
      (loaded) => !cancelled && setGeometry(loaded),
      // The map still shows the Stations without the body areas.
      (error: Error) => console.warn(error.message),
    )
    return () => {
      cancelled = true
    }
  }, [])
  return geometry
}
