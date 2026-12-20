'use client'

import Clear from '@mui/icons-material/Clear'
import Refresh from '@mui/icons-material/Refresh'
import Search from '@mui/icons-material/Search'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useTheme, type Theme } from '@mui/material/styles'

import { directoryToolbarFieldSx, refreshButtonSx } from '@/app/components/table/toolbar-styles'

type StitchNamedColors = Theme['stitch']['namedColors']

export type DirectoryToolbarSearchConfig = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  ariaLabel: string
  clearAria: string
}

export type DirectoryToolbarSelectOption = {
  value: string
  label: string
}

export type DirectoryToolbarSelectConfig = {
  value: string
  onChange: (value: string) => void
  label: string
  ariaLabel: string
  options: DirectoryToolbarSelectOption[]
}

export type DirectoryTableToolbarProps = {
  loaded: boolean
  fetching: boolean
  onRefresh: () => void
  refreshLabel: string
  nc: StitchNamedColors
  search?: DirectoryToolbarSearchConfig
  select?: DirectoryToolbarSelectConfig
}

export function DirectoryTableToolbar({
  loaded,
  fetching,
  onRefresh,
  refreshLabel,
  nc,
  search,
  select,
}: DirectoryTableToolbarProps) {
  const theme = useTheme()
  const fieldSx = directoryToolbarFieldSx(theme, nc)

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={2}
      alignItems={{ xs: 'stretch', md: 'center' }}
      justifyContent="space-between"
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        sx={{ flex: 1, minWidth: 0 }}
      >
        {search ? (
          <TextField
            type="text"
            inputMode="search"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder}
            inputProps={{ 'aria-label': search.ariaLabel, role: 'searchbox' }}
            size="small"
            disabled={!loaded}
            sx={{ flex: 1, maxWidth: { sm: 420 }, ...fieldSx }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: nc.on_surface_variant }} fontSize="small" aria-hidden />
                  </InputAdornment>
                ),
                endAdornment: search.value ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label={search.clearAria}
                      onClick={() => search.onChange('')}
                      edge="end"
                      disabled={!loaded}
                      sx={{ color: nc.on_surface_variant }}
                    >
                      <Clear fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
            }}
          />
        ) : null}

        {select ? (
          <FormControl size="small" disabled={!loaded} sx={{ minWidth: { xs: '100%', sm: 200 }, maxWidth: { sm: 280 }, ...fieldSx }}>
            <InputLabel id="directory-toolbar-select-label">{select.label}</InputLabel>
            <Select
              labelId="directory-toolbar-select-label"
              value={select.value}
              label={select.label}
              onChange={(e) => select.onChange(String(e.target.value))}
              inputProps={{ 'aria-label': select.ariaLabel }}
            >
              {select.options.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        ) : null}
      </Stack>

      <Button
        type="button"
        variant="contained"
        startIcon={
          !loaded || fetching ? <CircularProgress size={18} color="inherit" aria-hidden /> : <Refresh aria-hidden />
        }
        onClick={onRefresh}
        disabled={!loaded || fetching}
        sx={refreshButtonSx(theme)}
      >
        {refreshLabel}
      </Button>
    </Stack>
  )
}
