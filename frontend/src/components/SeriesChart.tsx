// The full Series of one Station, with zoom and pan. Depth to water is drawn on an
// inverted axis, so more water is always higher on the chart.
import { useEffect, useRef } from 'react'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import langFR from 'echarts/lib/i18n/langFR.js'
import { CanvasRenderer } from 'echarts/renderers'
import type { IsoDate } from '../data/contract'
import { formatDateFr, formatMetresFr } from '../format'
import { SERIES_QUANTITY_LABELS, type SeriesQuantity } from '../series'

echarts.use([LineChart, GridComponent, DataZoomComponent, TooltipComponent, CanvasRenderer])
echarts.registerLocale('FR', langFR)

const LINE_COLOR = '#2166ac'

interface SeriesChartProps {
  dates: IsoDate[]
  /** Metres, one per date, of the given quantity. */
  values: number[]
  quantity: SeriesQuantity
}

export default function SeriesChart({ dates, values, quantity }: SeriesChartProps) {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const element = container.current!
    const instance = echarts.init(element, null, { locale: 'FR' })
    chart.current = instance
    const resize = new ResizeObserver(() => instance.resize())
    resize.observe(element)
    return () => {
      resize.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    // Merged into the current option, so switching quantity keeps the zoom window.
    chart.current?.setOption({
      animation: false,
      grid: { left: 16, right: 24, top: 36, bottom: 72, containLabel: true },
      tooltip: {
        trigger: 'axis',
        formatter: (params: unknown) => {
          const [point] = params as { value: [IsoDate, number] }[]
          if (!point) return ''
          const [date, metres] = point.value
          return `${formatDateFr(date)}<br/>${SERIES_QUANTITY_LABELS[quantity]} : <b>${formatMetresFr(metres)} m</b>`
        },
      },
      xAxis: { type: 'time' },
      yAxis: {
        type: 'value',
        scale: true,
        inverse: quantity === 'depthToWater',
        name:
          quantity === 'depthToWater' ? 'Profondeur (m sous le sol)' : 'Niveau piézométrique (m)',
        // 'start' of an inverted axis is its top, where the name reads best.
        nameLocation: quantity === 'depthToWater' ? 'start' : 'end',
        nameTextStyle: { align: 'left' },
        axisLabel: { formatter: (metres: number) => formatMetresFr(metres) },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0 },
        { type: 'slider', xAxisIndex: 0, bottom: 16 },
      ],
      series: [
        {
          type: 'line',
          name: SERIES_QUANTITY_LABELS[quantity],
          data: dates.map((date, i) => [date, values[i]]),
          showSymbol: false,
          sampling: 'lttb',
          lineStyle: { width: 1.25, color: LINE_COLOR },
          itemStyle: { color: LINE_COLOR },
        },
      ],
    })
  }, [dates, values, quantity])

  return (
    <div
      ref={container}
      className="series-chart"
      role="img"
      aria-label={`Chronique : ${SERIES_QUANTITY_LABELS[quantity].toLowerCase()} au fil du temps`}
    />
  )
}
