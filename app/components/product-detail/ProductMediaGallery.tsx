'use client'

import Add from '@mui/icons-material/Add'

import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'
import { useEffect, useMemo, useRef, useState } from 'react'

import { bazaarStitchCardBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'

export type ProductMediaGalleryImage = {
  id: string
  src: string
  alt?: string
}

export type ProductMediaGalleryProps = {
  images: ProductMediaGalleryImage[]
  editable?: boolean
  /** Se dispara cuando el usuario elige archivos. */
  onSelectFiles?: (files: FileList) => void
}

export function ProductMediaGallery({ images, editable = true, onSelectFiles }: ProductMediaGalleryProps) {
  const theme = useTheme()
  const nc = theme.stitch.namedColors
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [previewUrls, setPreviewUrls] = useState<string[]>([])

  useEffect(() => {
    return () => {
      for (const url of previewUrls) URL.revokeObjectURL(url)
    }
  }, [previewUrls])

  const frameSx = {
    borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
    border: `1px solid ${alpha(nc.outline_variant, 0.75)}`,
    bgcolor: alpha(nc.surface_container, 0.35),
    overflow: 'hidden' as const,
  }

  const main = images[0]
  const secondary = images[1]
  const previewCountLabel = useMemo(() => {
    if (previewUrls.length <= 1) return ''
    return `${previewUrls.length} fotos`
  }, [previewUrls.length])

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.25} alignItems="stretch">
      <Box sx={{ ...frameSx, flex: 1, minHeight: 260 }}>
        {main ? (
          <Box
            component="img"
            src={main.src}
            alt={main.alt ?? ''}
            sx={{ width: '100%', minHeight: 260, objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Box sx={{ p: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Sin imagen principal
            </Typography>
          </Box>
        )}
      </Box>

      <Stack spacing={2.25} sx={{ width: { xs: '100%', md: 280 }, flex: '0 0 auto' }}>
        <Box sx={{ ...frameSx, minHeight: 124 }}>
          {secondary ? (
            <Box
              component="img"
              src={secondary.src}
              alt={secondary.alt ?? ''}
              sx={{ width: '100%', minHeight: 124, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Box sx={{ p: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Sin imagen secundaria
              </Typography>
            </Box>
          )}
        </Box>

        <Box
          role="group"
          aria-label="Subir foto"
          sx={{
            ...frameSx,
            minHeight: 124,
            borderStyle: 'dashed',
            borderWidth: 2,
            bgcolor: alpha(nc.surface_container_low, 0.25),
            display: 'grid',
            placeItems: 'center',
            px: 2,
            py: 2.5,
            opacity: editable ? 1 : 0.6,
          }}
        >
          <Stack spacing={1} alignItems="center">
            <Box
              component="input"
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const files = e.currentTarget.files
                /* v8 ignore start — cancelación del file picker (sin archivos) es difícil de simular en browser tests */
                if (!files || files.length === 0) return
                /* v8 ignore end */
                const urls = Array.from(files).map((f) => URL.createObjectURL(f))
                setPreviewUrls((prev) => {
                  for (const url of prev) URL.revokeObjectURL(url)
                  return urls
                })
                onSelectFiles?.(files)
                // Permite seleccionar el mismo archivo nuevamente.
                e.currentTarget.value = ''
              }}
              sx={{ display: 'none' }}
            />
            {previewUrls[0] ? (
              <Box
                sx={{
                  width: '100%',
                  maxWidth: 220,
                  borderRadius: `${bazaarStitchCardBorderRadiusPx}px`,
                  overflow: 'hidden',
                  border: `1px solid ${alpha(nc.outline_variant, 0.65)}`,
                  bgcolor: alpha(nc.surface_container, 0.15),
                }}
              >
                <Box component="img" src={previewUrls[0]} alt="Previsualización de foto subida" sx={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }} />
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 1.25, py: 1 }}>
                  <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
                    {previewCountLabel || 'Previsualización'}
                  </Typography>
                  <IconButton
                    type="button"
                    aria-label="Cambiar foto"
                    onClick={() => inputRef.current?.click()}
                    disabled={!editable}
                    size="small"
                    sx={{
                      bgcolor: alpha(nc.surface_container, 0.7),
                      border: `1px solid ${alpha(nc.outline_variant, 0.6)}`,
                      '&:hover': { bgcolor: alpha(nc.surface_container_high, 0.85) },
                    }}
                  >
                    <Add aria-hidden fontSize="small" />
                  </IconButton>
                </Stack>
              </Box>
            ) : (
              <>
                <IconButton
                  type="button"
                  aria-label="Subir foto"
                  onClick={() => inputRef.current?.click()}
                  disabled={!editable}
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: alpha(nc.surface_container, 0.8),
                    border: `1px solid ${alpha(nc.outline_variant, 0.8)}`,
                    '&:hover': { bgcolor: alpha(nc.surface_container_high, 0.85) },
                  }}
                >
                  <Add aria-hidden />
                </IconButton>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 800, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}
                >
                  Subir foto
                </Typography>
              </>
            )}
          </Stack>
        </Box>
      </Stack>
    </Stack>
  )
}

