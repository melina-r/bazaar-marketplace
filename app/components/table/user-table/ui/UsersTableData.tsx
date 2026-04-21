'use client'

import MoreVert from '@mui/icons-material/MoreVert'

import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { EntityAvatar } from '@/app/components/EntityAvatar'
import { StatusChip } from '@/app/components/StatusChip'
import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { UsersTableHeadRow } from '@/app/components/table/user-table/ui/UsersTableHeadRow'
import type { AdminUserRow } from '@/app/lib/users-gateway-response'

type StitchNamedColors = Theme['stitch']['namedColors']

function formatRegistered(iso: string, locale = 'es-AR'): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export type UsersTableDataProps = {
  rows: AdminUserRow[]
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  onViewUser?: (user: AdminUserRow) => void
  onMoreActions?: (user: AdminUserRow) => void
  theme: Theme
  nc: StitchNamedColors
  tablePaperSx: SxProps<Theme>
  headCellSx: SxProps<Theme>
}

export function UsersTableData({
  rows,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  onViewUser,
  onMoreActions,
  theme,
  nc,
  tablePaperSx,
  headCellSx,
}: UsersTableDataProps) {
  return (
    <TableContainer component={Paper} elevation={0} sx={tablePaperSx}>
      <Table aria-label="Tabla de usuarios del backoffice" size="medium">
        <TableHead>
          <UsersTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        <TableBody>
          {rows.map((u) => (
            <TableRow
              key={u.id}
              hover
              sx={{
                '&:last-of-type td': { borderBottom: 0 },
                '& td': { borderColor: nc.outline_variant, py: 2 },
              }}
            >
              <TableCell>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <EntityAvatar src={u.avatarUrl} name={u.fullName} dotColor={u.blocked ? nc.error : nc.tertiary} />
                  <Stack spacing={0.25} minWidth={0}>
                    <Typography
                      sx={{
                        fontFamily: theme.typography.subtitle1.fontFamily,
                        fontWeight: 700,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {u.fullName}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ fontSize: '0.8rem', wordBreak: 'break-word' }}
                    >
                      {u.email}
                    </Typography>
                  </Stack>
                </Stack>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ wordBreak: 'break-word', fontWeight: 600 }}>
                  {u.subtitle}
                </Typography>
              </TableCell>
              <TableCell>
                <StatusChip blocked={u.blocked} />
              </TableCell>
              <TableCell>
                <Typography variant="body2" color="text.secondary">
                  {formatRegistered(u.registeredAt)}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                  <Button
                    type="button"
                    variant="text"
                    onClick={() => onViewUser?.(u)}
                    sx={{
                      fontWeight: 800,
                      fontSize: 12,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      minWidth: 0,
                      px: 0.5,
                      color: 'primary.main',
                    }}
                  >
                    VER
                  </Button>
                  <IconButton
                    size="small"
                    aria-label={`Más acciones para ${u.fullName}`}
                    onClick={() => onMoreActions?.(u)}
                    sx={{ color: nc.on_surface_variant }}
                  >
                    <MoreVert fontSize="small" />
                  </IconButton>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePaginationFooter
        shownCount={rows.length}
        totalCount={denominator}
        itemLabel="usuarios"
        pageCount={pageCount}
        page={viewPage}
        onPageChange={onPageChange}
      />
    </TableContainer>
  )
}

