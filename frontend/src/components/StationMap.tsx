import 'maplibre-gl/dist/maplibre-gl.css'
import { setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useCallback, useMemo, useState } from 'react'
import Map, {
  Layer,
  NavigationControl,
  Popup,
  Source,
  type MapLayerMouseEvent,
} from 'react-map-gl/maplibre'
import type { FeatureCollection, Point } from 'geojson'
import type { StationEntry } from '../data/contract'
import { presentation, stationCategory } from '../status'
import StationTooltip from './StationTooltip'

// The only runtime call to an external service: OpenFreeMap basemap tiles.
const BASEMAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

// MapLibre 6 finds its worker at runtime, next to its own module file, so Vite never
// emits it and the map stays blank. Importing it with ?url makes Vite ship the file.
setWorkerUrl(maplibreWorkerUrl)

// MapLibre's control tooltips default to English.
const MAP_CONTROLS_FR = {
  'NavigationControl.ZoomIn': 'Zoom avant',
  'NavigationControl.ZoomOut': 'Zoom arrière',
  'NavigationControl.ResetBearing': 'Réorienter vers le nord',
}

// Wallonia, with a little margin.
const WALLONIA_BOUNDS: [[number, number], [number, number]] = [
  [2.8, 49.45],
  [6.45, 50.85],
]

export default function StationMap({ stations }: { stations: StationEntry[] }) {
  const stationPoints = useMemo<FeatureCollection<Point>>(
    () => ({
      type: 'FeatureCollection',
      features: stations.map((station) => {
        const { color, opacity } = presentation(stationCategory(station))
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [station.longitude, station.latitude] },
          properties: { code: station.code, color, opacity },
        }
      }),
    }),
    [stations],
  )
  const stationsByCode = useMemo(() => Object.fromEntries(stations.map((s) => [s.code, s])), [stations])

  const [hoveredCode, setHoveredCode] = useState<string | null>(null)
  const onMouseMove = useCallback((event: MapLayerMouseEvent) => {
    setHoveredCode((event.features?.[0]?.properties?.code as string | undefined) ?? null)
  }, [])
  const onMouseLeave = useCallback(() => setHoveredCode(null), [])
  const hovered = hoveredCode ? stationsByCode[hoveredCode] : undefined

  return (
    <Map
      initialViewState={{ bounds: WALLONIA_BOUNDS }}
      locale={MAP_CONTROLS_FR}
      mapStyle={BASEMAP_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={['stations']}
      cursor={hovered ? 'pointer' : 'grab'}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
    >
      <NavigationControl position="top-right" showCompass={false} />
      <Source id="stations" type="geojson" data={stationPoints}>
        <Layer
          id="stations"
          type="circle"
          paint={{
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 3.5, 12, 7],
            'circle-color': ['get', 'color'],
            'circle-opacity': ['get', 'opacity'],
            'circle-stroke-color': '#52606d',
            'circle-stroke-opacity': ['get', 'opacity'],
            'circle-stroke-width': 0.75,
          }}
        />
      </Source>
      {hovered && (
        <Popup
          longitude={hovered.longitude}
          latitude={hovered.latitude}
          closeButton={false}
          closeOnClick={false}
          offset={10}
        >
          <StationTooltip station={hovered} />
        </Popup>
      )}
    </Map>
  )
}
