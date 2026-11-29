import { useCallback, useMemo, useState } from 'react'
import Map, { Layer, NavigationControl, Source, type MapLayerMouseEvent } from 'react-map-gl/maplibre'
import type { FeatureCollection, Point, Position } from 'geojson'
import { useNavigate } from 'react-router'
import { useGroundwaterBodyGeometry } from '../data/client'
import type { GroundwaterBodyEntry, StationEntry } from '../data/contract'
import { stationPath } from '../routes'
import { bodyPresentation, stationDotStyle } from '../status'
import { BASEMAP_STYLE, BODY_FILL_OPACITY, BODY_HIGHLIGHT_COLOR, MAP_CONTROLS_FR } from './mapSetup'

const STATIONS_LAYER = 'stations'

type Bounds = [[number, number], [number, number]]

function boundsOf(rings: Position[][]): Bounds {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const ring of rings) {
    for (const [longitude, latitude] of ring) {
      west = Math.min(west, longitude)
      east = Math.max(east, longitude)
      south = Math.min(south, latitude)
      north = Math.max(north, latitude)
    }
  }
  return [
    [west, south],
    [east, north],
  ]
}

/** A small map of one Groundwater body: its area highlighted, with its Stations. */
export default function GroundwaterBodyMap({ body, stations }: { body: GroundwaterBodyEntry; stations: StationEntry[] }) {
  const { code } = body
  const geometry = useGroundwaterBodyGeometry()
  const feature = geometry?.features.find((f) => f.properties.code === code)
  const bounds = useMemo<Bounds | undefined>(() => {
    if (!feature) return undefined
    const { geometry: area } = feature
    return boundsOf(area.type === 'Polygon' ? area.coordinates : area.coordinates.flat())
  }, [feature])

  const stationPoints = useMemo<FeatureCollection<Point>>(
    () => ({
      type: 'FeatureCollection',
      features: stations.map((station) => {
        const { color, opacity } = stationDotStyle(station)
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [station.longitude, station.latitude] },
          properties: { code: station.code, color, opacity },
        }
      }),
    }),
    [stations],
  )

  const navigate = useNavigate()
  const [overStation, setOverStation] = useState(false)
  const onClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const stationCode = event.features?.[0]?.properties?.code as string | undefined
      if (stationCode) navigate(stationPath(stationCode))
    },
    [navigate],
  )

  // Wait for the area, so the map opens framed on it rather than on Wallonia.
  if (!geometry) return <p className="map-loading">Chargement de la carte…</p>
  if (!feature || !bounds) return null

  return (
    <Map
      initialViewState={{ bounds, fitBoundsOptions: { padding: 24 } }}
      locale={MAP_CONTROLS_FR}
      mapStyle={BASEMAP_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={[STATIONS_LAYER]}
      cursor={overStation ? 'pointer' : 'grab'}
      onMouseEnter={() => setOverStation(true)}
      onMouseLeave={() => setOverStation(false)}
      onClick={onClick}
    >
      <NavigationControl position="top-right" showCompass={false} />
      <Source id="groundwater-body" type="geojson" data={feature}>
        <Layer id="groundwater-body-fill" type="fill" paint={{ 'fill-color': bodyPresentation(body.status.class).color, 'fill-opacity': BODY_FILL_OPACITY }} />
        <Layer
          id="groundwater-body-outline"
          type="line"
          paint={{ 'line-color': BODY_HIGHLIGHT_COLOR, 'line-width': 2 }}
        />
      </Source>
      <Source id="stations" type="geojson" data={stationPoints}>
        <Layer
          id={STATIONS_LAYER}
          type="circle"
          paint={{
            'circle-radius': 5,
            'circle-color': ['get', 'color'],
            'circle-opacity': ['get', 'opacity'],
            'circle-stroke-color': '#52606d',
            'circle-stroke-opacity': ['get', 'opacity'],
            'circle-stroke-width': 0.75,
          }}
        />
      </Source>
    </Map>
  )
}
