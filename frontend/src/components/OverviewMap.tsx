import { useCallback, useMemo, useState } from 'react'
import Map, {
  Layer,
  NavigationControl,
  Popup,
  Source,
  type MapLayerMouseEvent,
} from 'react-map-gl/maplibre'
import type { ExpressionSpecification, FilterSpecification } from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'
import { useNavigate } from 'react-router'
import { useGroundwaterBodyGeometry } from '../data/client'
import type { GroundwaterBodyEntry, StationEntry } from '../data/contract'
import { groundwaterBodyPath, stationPath } from '../routes'
import { bodyPresentation, stationDotStyle } from '../status'
import GroundwaterBodyTooltip from './GroundwaterBodyTooltip'
import {
  BASEMAP_STYLE,
  BODY_FILL_COLOR,
  BODY_FILL_OPACITY,
  BODY_HIGHLIGHT_COLOR,
  MAP_CONTROLS_FR,
  WALLONIA_BOUNDS,
} from './mapSetup'
import StationTooltip from './StationTooltip'

const STATIONS_LAYER = 'stations'
const BODIES_LAYER = 'groundwater-bodies'

type Hovered =
  | { kind: 'station'; station: StationEntry }
  | { kind: 'body'; body: GroundwaterBodyEntry; longitude: number; latitude: number }

interface OverviewMapProps {
  stations: StationEntry[]
  groundwaterBodies: GroundwaterBodyEntry[]
  /** Only the bodies of this Formation are drawn; null draws them all. */
  formation: string | null
}

export default function OverviewMap({ stations, groundwaterBodies, formation }: OverviewMapProps) {
  const navigate = useNavigate()
  const bodyGeometry = useGroundwaterBodyGeometry()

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
  const stationsByCode = useMemo(() => Object.fromEntries(stations.map((s) => [s.code, s])), [stations])
  const bodiesByCode = useMemo(
    () => Object.fromEntries(groundwaterBodies.map((b) => [b.code, b])),
    [groundwaterBodies],
  )

  // Each body area is filled with its Status colour, looked up by code.
  const bodyFillColor = useMemo<ExpressionSpecification | string>(() => {
    const fallback = bodyPresentation('insufficientData').color
    // A match expression needs at least one code.
    if (groundwaterBodies.length === 0) return fallback
    const colorsByCode = groundwaterBodies.flatMap((b) => [b.code, bodyPresentation(b.status.class).color])
    return ['match', ['get', 'code'], ...colorsByCode, fallback] as unknown as ExpressionSpecification
  }, [groundwaterBodies])

  const [hovered, setHovered] = useState<Hovered | null>(null)
  const onMouseMove = useCallback(
    (event: MapLayerMouseEvent) => {
      // Features come topmost first, so a Station dot wins over the area under it.
      const feature = event.features?.[0]
      const code = feature?.properties?.code as string | undefined
      if (feature?.layer.id === STATIONS_LAYER && code && stationsByCode[code]) {
        setHovered({ kind: 'station', station: stationsByCode[code] })
      } else if (feature?.layer.id === BODIES_LAYER && code && bodiesByCode[code]) {
        const { lng, lat } = event.lngLat
        setHovered({ kind: 'body', body: bodiesByCode[code], longitude: lng, latitude: lat })
      } else {
        setHovered(null)
      }
    },
    [stationsByCode, bodiesByCode],
  )
  const onMouseLeave = useCallback(() => setHovered(null), [])
  const onClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0]
      const code = feature?.properties?.code as string | undefined
      // A Station dot drawn over a body opens the Station, as its tooltip promises.
      if (feature?.layer.id === STATIONS_LAYER && code) navigate(stationPath(code))
      else if (feature?.layer.id === BODIES_LAYER && code) navigate(groundwaterBodyPath(code))
    },
    [navigate],
  )

  // MapLibre rejects an undefined filter, so "every Formation" is spelled out.
  const formationFilter: FilterSpecification = formation
    ? ['==', ['get', 'formation'], formation]
    : ['has', 'formation']
  const hoveredBodyCode = hovered?.kind === 'body' ? hovered.body.code : ''

  return (
    <Map
      initialViewState={{ bounds: WALLONIA_BOUNDS }}
      locale={MAP_CONTROLS_FR}
      mapStyle={BASEMAP_STYLE}
      style={{ width: '100%', height: '100%' }}
      interactiveLayerIds={bodyGeometry ? [STATIONS_LAYER, BODIES_LAYER] : [STATIONS_LAYER]}
      cursor={hovered ? 'pointer' : 'grab'}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
    >
      <NavigationControl position="top-right" showCompass={false} />
      {bodyGeometry && (
        <Source id="groundwater-bodies" type="geojson" data={bodyGeometry}>
          <Layer
            id={BODIES_LAYER}
            type="fill"
            filter={formationFilter}
            paint={{ 'fill-color': bodyFillColor, 'fill-opacity': BODY_FILL_OPACITY }}
          />
          <Layer
            id="groundwater-bodies-outline"
            type="line"
            filter={formationFilter}
            paint={{ 'line-color': BODY_FILL_COLOR, 'line-width': 0.75, 'line-opacity': 0.6 }}
          />
          <Layer
            id="groundwater-bodies-highlight"
            type="line"
            // Filtered by Formation too, so a hidden body never stays outlined.
            filter={['all', formationFilter, ['==', ['get', 'code'], hoveredBodyCode]]}
            paint={{ 'line-color': BODY_HIGHLIGHT_COLOR, 'line-width': 2.5 }}
          />
        </Source>
      )}
      <Source id="stations" type="geojson" data={stationPoints}>
        <Layer
          id={STATIONS_LAYER}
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
      {hovered?.kind === 'station' && (
        <Popup
          longitude={hovered.station.longitude}
          latitude={hovered.station.latitude}
          closeButton={false}
          closeOnClick={false}
          offset={10}
        >
          <StationTooltip station={hovered.station} />
        </Popup>
      )}
      {hovered?.kind === 'body' && (
        <Popup
          longitude={hovered.longitude}
          latitude={hovered.latitude}
          closeButton={false}
          closeOnClick={false}
          offset={12}
        >
          <GroundwaterBodyTooltip body={hovered.body} />
        </Popup>
      )}
    </Map>
  )
}
