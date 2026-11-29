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
import { SERIES_QUANTITIES, type SeriesQuantity } from '../series'

echarts.use([LineChart, GridComponent, DataZoomComponent, TooltipComponent, CanvasRenderer])
echarts.registerLocale('FR', langFR)

const LINE_COLOR = '#2166ac'

interface SeriesChartProps {
  dates: IsoDate[]
  /** One per date, in metres: the Depth to water or the Groundwater level, as `quantity` says. */
  values: number[]
  quantity: SeriesQuantity
  /** The time axis runs to the As-of date, so a Stale Station's Series visibly stops short. */
  asOf: IsoDate
}

export default function SeriesChart({ dates, values, quantity, asOf }: SeriesChartProps) {
  const presentation = SERIES_QUANTITIES[quantity]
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
          return `${formatDateFr(date)}<br/>${presentation.label} : <b>${formatMetresFr(metres)} m</b>`
        },
      },
      xAxis: { type: 'time', max: asOf },
      yAxis: {
        type: 'value',
        scale: true,
        inverse: presentation.inverted,
        name: presentation.axisName,
        // The name goes on top: that is the 'start' of an inverted axis.
        nameLocation: presentation.inverted ? 'start' : 'end',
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
          name: presentation.label,
          data: dates.map((date, i) => [date, values[i]]),
          showSymbol: false,
          sampling: 'lttb',
          lineStyle: { width: 1.25, color: LINE_COLOR },
          itemStyle: { color: LINE_COLOR },
        },
      ],
    })
  }, [dates, values, presentation, asOf])

  return (
    <div
      ref={container}
      className="series-chart"
      role="img"
      aria-label={`Chronique : ${presentation.label.toLowerCase()} au fil du temps`}
    />
  )
}
