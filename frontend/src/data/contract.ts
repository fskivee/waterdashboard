// TypeScript view of contract/index.schema.json, contract/groundwater-bodies.schema.json
// and contract/station-detail.schema.json.
// The schemas are the source of truth: keep these types in step with them (the contract
// test checks the fixtures against them).
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'

export const SCHEMA_VERSION = 3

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
  /** The Groundwater body the Station belongs to, or null. */
  groundwaterBodyCode: string | null
  lastMeasurementDate: IsoDate
  status: StationStatus
  /** Last measurement more than 60 days before the As-of date. Keeps its last Status. */
  stale: boolean
}

export interface GroundwaterBodyEntry {
  /** Groundwater body code, e.g. "BERWM092". */
  code: string
  /** Official French name. */
  name: string
  formation: string
  /** Hydrographic district: Escaut, Meuse or Rhin. */
  district: string
  /** Official area, km². */
  areaKm2: number
  /** The SPW description sheet. */
  descriptionUrl: string
  /** Codes of the body's Stations on the dashboard, sorted; may be empty. */
  stationCodes: string[]
}

export interface DashboardIndex {
  schemaVersion: typeof SCHEMA_VERSION
  /** As-of date: the latest measurement across all Series. */
  asOf: IsoDate
  attributions: Attribution[]
  groundwaterBodies: GroundwaterBodyEntry[]
  stations: StationEntry[]
}

/** groundwater_bodies.geojson: the body areas the map draws (contract/groundwater-bodies.schema.json). */
export type GroundwaterBodyGeometry = FeatureCollection<
  Polygon | MultiPolygon,
  { code: string; formation: string }
>

/** stations/<code>.json: one Station's well details and full daily Series (contract/station-detail.schema.json). */
export interface StationDetail {
  schemaVersion: typeof SCHEMA_VERSION
  /** Station code, e.g. "PZ1095". */
  code: string
  name: string
  /** SPW well code, e.g. "67/7/6/003". */
  wellCode: string
  commune: string
  formerCommune: string
  /** Kind of well, as SPW names it, e.g. "PUITS FORE". */
  nature: string
  /** Total depth of the well below ground, m. Not a Depth to water. */
  wellDepthM: number | null
  /** Screen interval below ground, m. */
  screenTopDepthM: number | null
  screenBottomDepthM: number | null
  /** Ground elevation, m; null means no Groundwater level. */
  groundElevationM: number | null
  /** Elevation of the measuring reference point, m. */
  referenceElevationM: number | null
  /** Part of the network reported under the EU Water Framework Directive. */
  euDirectiveNetwork: boolean | null
  /** How the well is read, e.g. "manuel". */
  readingMethod: string
  /** The full daily Series, oldest first, as two parallel arrays. */
  series: {
    dates: IsoDate[]
    /** m; a larger value means less water. */
    depthToWaterM: number[]
  }
}
