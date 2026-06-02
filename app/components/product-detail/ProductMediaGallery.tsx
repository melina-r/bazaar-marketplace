'use client'

import ChevronLeft from '@mui/icons-material/ChevronLeft'
import ChevronRight from '@mui/icons-material/ChevronRight'

import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { useCallback, useState } from 'react'

import { productDetailSectionSx, productDetailSectionTitleSx } from '@/app/components/product-detail/product-detail-section'
import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

export type ProductMediaGalleryImage = {
  id: string
  src: string
  alt?: string
}

export type ProductMediaGalleryProps = {
  images: ProductMediaGalleryImage[]
}

/** Altura mínima del visor en móvil y cuando la columna no estira. */
const VIEWPORT_MIN_HEIGHT = 280

function clampGalleryIndex(i: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(0, i), count - 1)
}

export function ProductMediaGallery({ images }: ProductMediaGalleryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const { t } = useTranslations()
  const [index, setIndex] = useState(0)

  const count = images.length
  const safeIndex = clampGalleryIndex(index, count)

  const goPrev = useCallback(() => {
    if (count <= 1) return
    setIndex((i) => (clampGalleryIndex(i, count) - 1 + count) % count)
  }, [count])

  const goNext = useCallback(() => {
    if (count <= 1) return
    setIndex((i) => (clampGalleryIndex(i, count) + 1) % count)
  }, [count])

  const current = count > 0 ? images[safeIndex] : null

  const viewportSx = {
    position: 'relative' as const,
    width: '100%',
    flex: { lg: 1 },
    minHeight: VIEWPORT_MIN_HEIGHT,
    height: { xs: VIEWPORT_MIN_HEIGHT, lg: 'auto' },
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
    bgcolor: alpha(nc.surface_container_low, 0.5),
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }

  const navButtonSx = {
    position: 'absolute' as const,
    top: '50%',
    transform: 'translateY(-50%)',
    bgcolor: alpha(nc.surface_container_lowest, 0.92),
    border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
    boxShadow: theme.stitch.editorialShadow,
    '&:hover': { bgcolor: nc.surface_container_lowest },
  }

  return (
    <Stack spacing={2} sx={{ ...productDetailSectionSx(theme), height: '100%', flex: 1, minHeight: 0 }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={1}>
        <Typography component="h2" variant="subtitle1" sx={productDetailSectionTitleSx(theme)}>
          {t('products.detail.media.title')}
        </Typography>
        {count > 0 ? (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }} aria-live="polite">
            {safeIndex + 1} / {count}
          </Typography>
        ) : null}
      </Stack>

      <Box
        role="region"
        aria-label={t('products.detail.media.galleryAria')}
        aria-roledescription={t('products.detail.media.carouselRole')}
        sx={viewportSx}
      >
        {current ? (
          <>
            <Box
              component="img"
              src={current.src}
              alt={current.alt ?? t('products.detail.media.imageAlt', { index: safeIndex + 1 })}
              sx={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
              }}
            />
            {count > 1 ? (
              <>
                <IconButton
                  type="button"
                  aria-label={t('products.detail.media.prev')}
                  onClick={goPrev}
                  sx={{ ...navButtonSx, left: 12 }}
                  size="small"
                >
                  <ChevronLeft aria-hidden />
                </IconButton>
                <IconButton
                  type="button"
                  aria-label={t('products.detail.media.next')}
                  onClick={goNext}
                  sx={{ ...navButtonSx, right: 12 }}
                  size="small"
                >
                  <ChevronRight aria-hidden />
                </IconButton>
              </>
            ) : null}
          </>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, px: 2, textAlign: 'center' }}>
            {t('products.detail.media.empty')}
          </Typography>
        )}
      </Box>

      {count > 1 ? (
        <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" useFlexGap role="tablist" aria-label={t('products.detail.media.thumbnails')}>
          {images.map((img, i) => {
            const selected = i === safeIndex
            return (
              <Box
                key={img.id}
                component="button"
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={img.alt ?? t('products.detail.media.viewImage', { index: i + 1 })}
                onClick={() => setIndex(i)}
                sx={{
                  p: 0,
                  border: `2px solid ${selected ? theme.palette.primary.main : alpha(nc.outline_variant, 0.75)}`,
                  borderRadius: 2,
                  width: 56,
                  height: 56,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  bgcolor: alpha(nc.surface_container, 0.35),
                  opacity: selected ? 1 : 0.75,
                  '&:hover': { opacity: 1 },
                }}
              >
                <Box
                  component="img"
                  src={img.src}
                  alt=""
                  sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                />
              </Box>
            )
          })}
        </Stack>
      ) : null}
    </Stack>
  )
}
