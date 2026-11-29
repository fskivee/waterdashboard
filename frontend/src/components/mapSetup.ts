// What every map on the site shares: the basemap, French controls and the MapLibre worker.
import 'maplibre-gl/dist/maplibre-gl.css'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

// The only runtime call to an external service: OpenFreeMap basemap tiles.
export const BASEMAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

// MapLibre 6 finds its worker at runtime, next to its own module file, so Vite never
// emits it and the map stays blank. Importing it with ?url makes Vite ship the file.
setWorkerUrl(maplibreWorkerUrl)

// MapLibre's control tooltips default to English.
export const MAP_CONTROLS_FR = {
  'NavigationControl.ZoomIn': 'Zoom avant',
  'NavigationControl.ZoomOut': 'Zoom arrière',
  'NavigationControl.ResetBearing': 'Réorienter vers le nord',
}

// Wallonia, with a little margin.
export const WALLONIA_BOUNDS: [[number, number], [number, number]] = [
  [2.8, 49.45],
  [6.45, 50.85],
]

/** Groundwater body areas: filled with their Status colour, light enough to keep the
 * Station dots readable on top, with a dark outline on the highlighted one. */
export const BODY_FILL_OPACITY = 0.3
export const BODY_FILL_COLOR = '#5b7083'
export const BODY_HIGHLIGHT_COLOR = '#1f2933'
