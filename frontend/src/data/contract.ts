// TypeScript view of contract/index.schema.json. The schema is the source of truth:
// keep these types in step with it (the contract test checks the fixtures against it).

export const SCHEMA_VERSION = 2

/** ISO calendar date, e.g. "2026-03-11". */
export type IsoDate = string

export interface Attribution {
  /** French credit text. */
  label: string
  url?: string
  licence?: string
}

/** A calendar month, e.g. "2026-02". */
export type YearMonth = string

export type StatusClass = 'veryLow' | 'low' | 'normal' | 'high' | 'veryHigh'

/** A Station's Status (ADR 0001). */
export type StationStatus =
  | {
      class: StatusClass
      /** 0-100, one decimal. High means more water than usual. */
      percentile: number
      assessedMonth: YearMonth
    }
  | {
      class: 'insufficientHistory'
      /** Earlier years with a reading in the assessed calendar month; a Status needs 8. */
      yearsAvailable: number
      /** Absent when the Series has no complete month yet. */
      assessedMonth?: YearMonth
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
  status: StationStatus
  /** Last measurement more than 60 days before the As-of date. Keeps its last Status. */
  stale: boolean
}

export interface DashboardIndex {
  schemaVersion: typeof SCHEMA_VERSION
  /** As-of date: the latest measurement across all Series. */
  asOf: IsoDate
  attributions: Attribution[]
  stations: StationEntry[]
}
