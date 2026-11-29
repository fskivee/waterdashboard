// TypeScript view of contract/index.schema.json. The schema is the source of truth:
// keep these types in step with it (the contract test checks the fixtures against it).

export const SCHEMA_VERSION = 1

/** ISO calendar date, e.g. "2026-03-11". */
export type IsoDate = string

export interface Attribution {
  /** French credit text. */
  label: string
  url?: string
  licence?: string
}

export interface StationEntry {
  /** Station code, e.g. "PZ1095". */
  code: string
  name: string
  commune: string
  /** WGS84, degrees. */
  longitude: number
  latitude: number
  lastMeasurementDate: IsoDate
}

export interface DashboardIndex {
  schemaVersion: typeof SCHEMA_VERSION
  /** As-of date: the latest measurement across all Series. */
  asOf: IsoDate
  attributions: Attribution[]
  stations: StationEntry[]
}
