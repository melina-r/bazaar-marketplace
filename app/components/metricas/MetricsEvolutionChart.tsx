'use client'

import { useCallback, useMemo } from 'react'

import { alpha, useTheme, type Theme } from '@mui/material/styles'
import { BarChart } from '@mui/x-charts/BarChart'
import { LineChart } from '@mui/x-charts/LineChart'

import type { MetricsChartKind } from '@/app/lib/metrics-chart-kind'
import type { MetricsChartPoint } from '@/app/lib/metrics-chart-points'
import { formatMetricsChartAxisTick } from '@/app/lib/metrics-chart-points'

export type MetricsChartAccent = 'users' | 'orders'

export type MetricsEvolutionChartProps = {
  points: MetricsChartPoint[]
  accent?: MetricsChartAccent
  chartKind?: MetricsChartKind
  formatYAxisValue?: (value: number) => string
}

function seriesColor(theme: Theme, accent: MetricsChartAccent): string {
  const nc = theme.stitch.namedColors
  const base = accent === 'orders' ? nc.primary : nc.tertiary
  return alpha(base, theme.palette.mode === 'dark' ? 0.72 : 0.88)
}

function chartSx(theme: Theme, color: string) {
  const nc = theme.stitch.namedColors
  return {
    '& .MuiChartsGrid-line': {
      stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.18 : 0.35),
      strokeDasharray: '3 6',
    },
    '& .MuiChartsAxis-line': { stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.45) },
    '& .MuiChartsAxis-tick': { stroke: alpha(nc.outline_variant, theme.palette.mode === 'dark' ? 0.2 : 0.45) },
    '& .MuiBarElement-root': {
      filter: `drop-shadow(0px 16px 30px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.22 : 0.08)})`,
    },
    '& .MuiBarElement-root.Mui-highlighted': {
      filter: `drop-shadow(0px 22px 44px ${alpha(color, theme.palette.mode === 'dark' ? 0.28 : 0.2)})`,
    },
    '& .MuiAreaElement-root': {
      fill: alpha(color, theme.palette.mode === 'dark' ? 0.28 : 0.22),
    },
    '& .MuiLineElement-root': {
      stroke: color,
      strokeWidth: 2.5,
    },
  }
}

/** Chunk async: empaqueta `@mui/x-charts` solo cuando hace falta el gráfico. */
export function MetricsEvolutionChart({
  points,
  accent = 'users',
  chartKind = 'bar',
  formatYAxisValue,
}: MetricsEvolutionChartProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const color = seriesColor(theme, accent)
  const xKeys = useMemo(() => points.map((point) => point.dayKey || point.label), [points])
  const values = useMemo(() => points.map((point) => point.value), [points])

  const axisValueFormatter = useCallback(
    (value: string, context: { location: string }) =>
      formatMetricsChartAxisTick(points, value, context.location === 'tick' ? 'tick' : 'tooltip'),
    [points],
  )

  const tickLabelStyle = {
    fontFamily: theme.typography.fontFamily,
    fontWeight: 800,
    fill: nc.on_surface_variant,
  } as const

  const yTickLabelStyle = {
    fontFamily: theme.typography.fontFamily,
    fontWeight: 700,
    fill: nc.on_surface_variant,
  } as const

  const yAxisValueFormatter = useCallback(
    (value: number | null) => (value === null ? '' : formatYAxisValue ? formatYAxisValue(value) : String(value)),
    [formatYAxisValue],
  )

  if (chartKind === 'area') {
    return (
      <LineChart
        height={180}
        hideLegend
        sx={chartSx(theme, color)}
        xAxis={[
          {
            scaleType: 'point',
            data: xKeys,
            valueFormatter: axisValueFormatter,
            tickLabelStyle,
          },
        ]}
        yAxis={[{ tickLabelStyle: yTickLabelStyle, min: 0, valueFormatter: yAxisValueFormatter }]}
        series={[
          {
            data: values,
            color,
            area: true,
            showMark: false,
            curve: 'monotoneX',
          },
        ]}
        margin={{ left: 28, right: 12, top: 8, bottom: 28 }}
        grid={{ horizontal: true }}
      />
    )
  }

  return (
    <BarChart
      height={180}
      hideLegend
      sx={chartSx(theme, color)}
      xAxis={[
        {
          scaleType: 'band',
          data: xKeys,
          valueFormatter: axisValueFormatter,
          tickLabelStyle,
        },
      ]}
      yAxis={[{ tickLabelStyle: yTickLabelStyle, min: 0, valueFormatter: yAxisValueFormatter }]}
      series={[
        {
          data: values,
          color,
          highlightScope: { highlight: 'item', fade: 'global' },
        },
      ]}
      margin={{ left: 28, right: 12, top: 8, bottom: 28 }}
      borderRadius={10}
      grid={{ horizontal: true }}
    />
  )
}
