import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableHead from '@mui/material/TableHead'

import { ProductTableHeadRow } from '@/app/components/table/product-table/ui/ProductTableHeadRow'

function Demo({ kind }: { kind: 'object' | 'array' | 'actions' }) {
  const headCellSxBase = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    color: 'text.secondary',
    bgcolor: 'background.default',
    borderBottom: 0,
    px: 2.25,
    py: 0.75,
  }

  const headCellSx =
    kind === 'array' ? ([headCellSxBase, { outline: '1px solid transparent' }] as const) : headCellSxBase

  const actionsCellSx = kind === 'actions' ? ({ color: 'primary.main' } as const) : undefined

  return (
    <Box sx={{ bgcolor: 'background.default', p: 2 }}>
      <Table aria-label="Demo head row">
        <TableHead>
          <ProductTableHeadRow headCellSx={headCellSx} actionsCellSx={actionsCellSx} />
        </TableHead>
      </Table>
    </Box>
  )
}

const meta = {
  title: 'Bazaar/ProductTableHeadRow',
  component: Demo,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const HeadSxObjeto: Story = {
  args: { kind: 'object' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('columnheader', { name: /producto/i })).toBeInTheDocument()
  },
}

export const HeadSxArray: Story = {
  args: { kind: 'array' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('columnheader', { name: /vendedor/i })).toBeInTheDocument()
  },
}

export const ConActionsSx: Story = {
  args: { kind: 'actions' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('columnheader', { name: /acciones/i })).toBeInTheDocument()
  },
}

