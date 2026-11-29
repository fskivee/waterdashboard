// Paths of the shareable pages, inside the hash router (#/masses-d-eau/BERWM092).

export const GROUNDWATER_BODY_ROUTE = '/masses-d-eau/:code'
export const STATION_ROUTE = '/stations/:code'

export const groundwaterBodyPath = (code: string) => `/masses-d-eau/${encodeURIComponent(code)}`
export const stationPath = (code: string) => `/stations/${encodeURIComponent(code)}`
