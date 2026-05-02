'use client'

import { useMemo } from 'react'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import { alpha, keyframes, useTheme } from '@mui/material/styles'

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

type TrendPulseSegmentProps = {
  widthPx: number
  heightPx: number
  offsetPx: number
  totalW: number
  baseBg: string
  bandCore: string
  sweepShift: ReturnType<typeof keyframes>
  sweepDuration: string
  linearEasing: string
  a0: number
  a1: number
  a2: number
  a3: number
  widthTransition: string
}

function TrendPulseSegment({
  widthPx,
  heightPx,
  offsetPx,
  totalW,
  baseBg,
  bandCore,
  sweepShift,
  sweepDuration,
  linearEasing,
  a0,
  a1,
  a2,
  a3,
  widthTransition,
}: TrendPulseSegmentProps) {
  const sweepStrip = `repeating-linear-gradient(90deg,
    transparent 0px,
    transparent ${a0}px,
    ${bandCore} ${a1}px,
    ${bandCore} ${a2}px,
    transparent ${a3}px,
    transparent ${totalW}px)`

  return (
    <Box
      sx={{
        width: widthPx,
        height: heightPx,
        borderRadius: 999,
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
        bgcolor: baseBg,
        transition: widthTransition,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: -offsetPx,
          top: 0,
          width: totalW * 2,
          height: '100%',
          backgroundImage: sweepStrip,
          backgroundSize: `${totalW}px 100%`,
          animation: `${sweepShift} ${sweepDuration} ${linearEasing} infinite`,
          willChange: 'transform',
          '@media (prefers-reduced-motion: reduce)': {
            animation: 'none',
            transform: `translateX(${0.36 * totalW}px)`,
          },
        }}
      />
    </Box>
  )
}

export type TrendPulseProps = {
  accent: string
  /** Valores 0..1 que modulan el ancho de las píldoras (mock). */
  spark?: number[]
}

export function TrendPulse({ accent, spark }: TrendPulseProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors

  const linearMs = 520
  const linearEasing = 'linear'
  const widthTransition = theme.transitions.create('width', {
    duration: linearMs,
    easing: linearEasing,
  })

  const pts = spark?.length ? spark : [0.35, 0.55, 0.45, 0.7]
  const avg = pts.reduce((a, b) => a + b, 0) / pts.length
  const t = clamp(avg, 0.25, 0.95)

  const w1 = Math.round(14 + 10 * (1 - t))
  const w3 = Math.round(18 + 12 * t)
  const w4 = Math.round(22 + 14 * t)

  const gapPx = parseFloat(theme.spacing(0.6))
  const totalW = w1 + gapPx + 7 + gapPx + w3 + gapPx + w4
  const o1 = 0
  const o2 = w1 + gapPx
  const o3 = o2 + 7 + gapPx
  const o4 = o3 + w3 + gapPx

  const g1 = alpha(nc.on_surface_variant, theme.palette.mode === 'dark' ? 0.22 : 0.18)
  const g2 = alpha(nc.on_surface_variant, theme.palette.mode === 'dark' ? 0.35 : 0.28)
  const g3 = alpha(nc.on_surface_variant, theme.palette.mode === 'dark' ? 0.42 : 0.34)
  const g4 = alpha(nc.on_surface_variant, theme.palette.mode === 'dark' ? 0.48 : 0.4)

  const sweepDuration = '2.35s'
  const bandCore = alpha(accent, theme.palette.mode === 'dark' ? 0.88 : 0.82)
  const a0 = Math.round(0.34 * totalW)
  const a1 = Math.round(0.44 * totalW)
  const a2 = Math.round(0.56 * totalW)
  const a3 = Math.round(0.66 * totalW)

  const sweepShift = useMemo(
    () => keyframes`
      0% {
        transform: translateX(-${totalW}px);
      }
      100% {
        transform: translateX(0);
      }
    `,
    [totalW],
  )

  const segmentProps = {
    totalW,
    bandCore,
    sweepShift,
    sweepDuration,
    linearEasing,
    a0,
    a1,
    a2,
    a3,
    widthTransition,
  }

  return (
    <Stack spacing={0.75} alignItems="center" aria-hidden data-testid="trend-pulse">
      <Box
        sx={{
          display: 'inline-flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing(0.6),
        }}
      >
        <TrendPulseSegment {...segmentProps} widthPx={w1} heightPx={6} offsetPx={o1} baseBg={g1} />
        <TrendPulseSegment {...segmentProps} widthPx={7} heightPx={7} offsetPx={o2} baseBg={g2} />
        <TrendPulseSegment {...segmentProps} widthPx={w3} heightPx={6} offsetPx={o3} baseBg={g3} />
        <TrendPulseSegment {...segmentProps} widthPx={w4} heightPx={6} offsetPx={o4} baseBg={g4} />
      </Box>
    </Stack>
  )
}
