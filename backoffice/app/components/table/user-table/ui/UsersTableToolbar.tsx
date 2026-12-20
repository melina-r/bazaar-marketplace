'use client'

import Clear from '@mui/icons-material/Clear'
import Search from '@mui/icons-material/Search'

import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useTheme, type Theme } from '@mui/material/styles'

import { refreshButtonSx } from '@/app/components/table/toolbar-styles'
import { bazaarStitchShapeBorderRadiusPx } from '@/app/design-tokens/bazaar-stitch'
import { useTranslations } from '@/app/i18n/use-translations'

type StitchNamedColors = Theme['stitch']['namedColors']

export type UsersTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  onRefresh: () => void
  nc: StitchNamedColors
  searchValue: string
  onSearchChange: (value: string) => void
}

export function UsersTableToolbar({
  loaded,
  fetching,
  onRefresh,
  nc,
  searchValue,
  onSearchChange,
}: UsersTableToolbarProps) {
  const { t } = useTranslations()
  const theme = useTheme()

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', sm: 'center' }}
      justifyContent="space-between"
    >
      <TextField
        type="text"
        inputMode="search"
        value={searchValue}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={t('users.table.search.placeholder')}
        inputProps={{ 'aria-label': t('users.table.search.aria'), role: 'searchbox' }}
        size="small"
        sx={{
          flex: 1,
          maxWidth: { sm: 420 },
          '& .MuiOutlinedInput-root': {
            borderRadius: `${bazaarStitchShapeBorderRadiusPx}px`,
            bgcolor: nc.surface_container_lowest,
          },
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search sx={{ color: nc.on_surface_variant }} fontSize="small" aria-hidden />
              </InputAdornment>
            ),
            endAdornment: searchValue ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label={t('users.table.search.clear')}
                  onClick={() => onSearchChange('')}
                  edge="end"
                >
                  <Clear fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
      />
      <Button
        type="button"
        variant="contained"
        onClick={onRefresh}
        disabled={!loaded || fetching}
        sx={refreshButtonSx(theme)}
      >
        {t('users.table.refresh')}
      </Button>
    </Stack>
  )
}
