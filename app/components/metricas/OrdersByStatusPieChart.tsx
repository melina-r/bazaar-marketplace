'use client'

import { alpha, useTheme } from '@mui/material/styles'
import { PieChart } from '@mui/x-charts/PieChart'

export type OrdersByStatusPieDatum = {
  id: number
  value: number
  label: string
  color: string
}

export type OrdersByStatusPieChartProps = {
  data: OrdersByStatusPieDatum[]
}

/** Chunk async: solo se empaqueta con `@mui/x-charts` cuando hace falta el gráfico. */
export function OrdersByStatusPieChart({ data }: OrdersByStatusPieChartProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  return (
    <PieChart
      width={220}
      height={220}
      hideLegend
      sx={{
        '& .MuiPieArc-root': {
          filter: `drop-shadow(0px 18px 34px ${alpha(nc.inverse_surface, theme.palette.mode === 'dark' ? 0.25 : 0.08)})`,
        },
        '& .MuiPieArc-root.Mui-highlighted': {
          filter: `drop-shadow(0px 22px 44px ${alpha(nc.primary, theme.palette.mode === 'dark' ? 0.25 : 0.16)})`,
        },
      }}
      series={[
        {
          innerRadius: 62,
          outerRadius: 86,
          paddingAngle: 4,
          cornerRadius: 10,
          startAngle: -90,
          endAngle: 270,
          highlightScope: { highlight: 'item', fade: 'global' },
          data,
        },
      ]}
    />
  )
}
