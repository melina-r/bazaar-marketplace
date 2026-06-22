'use client'

import Typography from '@mui/material/Typography'

export type MetricsSectionHeadingProps = {
  title: string
}

export function MetricsSectionHeading({ title }: MetricsSectionHeadingProps) {
  return (
    <Typography
      component="h2"
      variant="overline"
      sx={{
        display: 'block',
        letterSpacing: '0.2em',
        fontWeight: 900,
        color: 'primary.main',
        mb: 0.5,
      }}
    >
      {title}
    </Typography>
  )
}
