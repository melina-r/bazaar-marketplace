'use client'

import { alpha, useTheme } from '@mui/material/styles'
import { BarChart } from '@mui/x-charts/BarChart'

export type UsersEvolutionBarChartProps = {
  points: { label: string; value: number }[]
}

/** Chunk async: solo se empaqueta con `@mui/x-charts` cuando hace falta el gráfico. */
export function UsersEvolutionBarChart({ points }: UsersEvolutionBarChartProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <BarChart
      height={230}
      hideLegend
      sx={{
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
          filter: `drop-shadow(0px 22px 44px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.22 : 0.16)})`,
        },
      }}
      xAxis={[
        {
          scaleType: 'band',
          data: points.map((p) => p.label),
          tickLabelStyle: { fontFamily: theme.typography.fontFamily, fontWeight: 800, fill: nc.on_surface_variant },
        },
      ]}
      yAxis={[
        {
          tickLabelStyle: { fontFamily: theme.typography.fontFamily, fontWeight: 700, fill: nc.on_surface_variant },
        },
      ]}
      series={[
        {
          data: points.map((p) => p.value),
          color: alpha(nc.primary_container, theme.palette.mode === 'dark' ? 0.75 : 0.92),
          highlightScope: { highlight: 'item', fade: 'global' },
        },
      ]}
      margin={{ left: 36, right: 18, top: 12, bottom: 28 }}
      borderRadius={14}
      grid={{ horizontal: true }}
    />
  )
}
