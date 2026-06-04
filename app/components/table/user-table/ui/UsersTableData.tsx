'use client'

import BlockIcon from '@mui/icons-material/Block'
import LockOpenIcon from '@mui/icons-material/LockOpen'

import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { alpha, type Theme } from '@mui/material/styles'
import type { SxProps } from '@mui/system'

import { EntityAvatar } from '@/app/components/EntityAvatar'
import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'
import { useTranslations } from '@/app/i18n/use-translations'
import { CopyableUserId } from '@/app/components/table/user-table/ui/CopyableUserId'
import { UsersTableBodySkeleton } from '@/app/components/table/user-table/ui/UsersTableSkeleton'
import { UsersTableHeadRow } from '@/app/components/table/user-table/ui/UsersTableHeadRow'
import type { AdminUserProfileRow } from '@/app/lib/user-profiles-gateway-response'

type StitchNamedColors = Theme['stitch']['namedColors']

function formatRegistered(iso: string, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export type UsersTableDataProps = {
  rows: AdminUserProfileRow[]
  /** Coincide con `pageSize` del listado; define cuántas filas skeleton pintar en carga. */
  pageSize: number
  pageCount: number
  viewPage: number
  denominator: number
  onPageChange: (page: number) => void
  /** Pedido del admin para alternar el `adminStatus` del usuario (bloquear/desbloquear). */
  onAdminStatusActionClick?: (user: AdminUserProfileRow) => void
  /** Solo el tbody muestra skeleton; cabecera y pie siguen visibles. */
  bodyLoading?: boolean
  theme: Theme
  nc: StitchNamedColors
  tablePaperSx: SxProps<Theme>
  headCellSx: SxProps<Theme>
}

export function UsersTableData({
  rows,
  pageSize,
  pageCount,
  viewPage,
  denominator,
  onPageChange,
  onAdminStatusActionClick,
  bodyLoading = false,
  theme,
  nc,
  tablePaperSx,
  headCellSx,
}: UsersTableDataProps) {
  const { t, intlLocale } = useTranslations()
  const skeletonBarSx: SxProps<Theme> = {
    bgcolor: alpha(nc.outline_variant, 0.55),
    transform: 'none',
    '&::after': {
      background: `linear-gradient(90deg, transparent, ${alpha(theme.palette.primary.main, 0.08)}, transparent)`,
    },
  }

  return (
    <TableContainer component={Paper} elevation={0} sx={tablePaperSx}>
      <Table
        aria-label={t('users.directory.tableAriaLabel')}
        size="medium"
        aria-busy={bodyLoading}
      >
        <TableHead>
          <UsersTableHeadRow headCellSx={headCellSx} />
        </TableHead>
        {bodyLoading ? (
          <UsersTableBodySkeleton
            nc={nc}
            skeletonBarSx={skeletonBarSx}
            rowCount={Math.max(1, pageSize)}
          />
        ) : (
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
                    <EntityAvatar src={u.imageUri} name={`${u.firstName} ${u.lastName}`} dotColor={nc.tertiary} />
                    <Stack spacing={0.25} minWidth={0}>
                      <Typography
                        sx={{
                          fontFamily: theme.typography.subtitle1.fontFamily,
                          fontWeight: 700,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        {u.firstName} {u.lastName}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontSize: '0.8rem', wordBreak: 'break-word' }}
                      >
                        @{u.username}
                      </Typography>
                    </Stack>
                  </Stack>
                </TableCell>
                <TableCell>
                  <CopyableUserId userId={u.userId} />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                    {u.email?.trim() ? u.email : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ wordBreak: 'break-word', fontWeight: 700 }}>
                    {u.dni}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                    {u.location}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {formatRegistered(u.createdAt, intlLocale)}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                    {u.adminStatus === 'blocked' ? (
                      <Button
                        type="button"
                        variant="outlined"
                        color="primary"
                        size="small"
                        startIcon={<LockOpenIcon fontSize="small" aria-hidden />}
                        onClick={() => onAdminStatusActionClick?.(u)}
                        aria-label={t('users.table.rowActions.unblock', {
                          name: `${u.firstName} ${u.lastName}`.trim(),
                        })}
                        sx={{
                          fontWeight: 800,
                          fontSize: 12,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          borderRadius: 2,
                        }}
                      >
                        {t('users.table.unblock')}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outlined"
                        color="error"
                        size="small"
                        startIcon={<BlockIcon fontSize="small" aria-hidden />}
                        onClick={() => onAdminStatusActionClick?.(u)}
                        aria-label={t('users.table.rowActions.block', {
                          name: `${u.firstName} ${u.lastName}`.trim(),
                        })}
                        sx={{
                          fontWeight: 800,
                          fontSize: 12,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          borderRadius: 2,
                        }}
                      >
                        {t('users.table.block')}
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
      <TablePaginationFooter
        shownCount={bodyLoading ? (rows.length > 0 ? rows.length : pageSize) : rows.length}
        totalCount={denominator}
        itemLabel={t('users.directory.paginationItemLabel')}
        pageCount={pageCount}
        page={viewPage}
        onPageChange={onPageChange}
        paginationDisabled={bodyLoading}
      />
    </TableContainer>
  )
}
