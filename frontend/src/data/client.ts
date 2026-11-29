import { useEffect, useState } from 'react'
import { SCHEMA_VERSION, type DashboardIndex } from './contract'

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
