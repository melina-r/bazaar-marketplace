import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

import Box from '@mui/material/Box'

import { parseBffPaginatedList } from '@/app/lib/gateway/bff-paginated-list'

function BffPaginatedListStoryShell() {
  return <Box aria-hidden sx={{ display: 'none' }} />
}

const meta = {
  title: 'Bazaar/Lib/BffPaginatedList',
  component: BffPaginatedListStoryShell,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof BffPaginatedListStoryShell>

export default meta
type Story = StoryObj<typeof meta>

type Row = { id: string }

function parseDemoRow(item: unknown): Row | null {
  if (item !== null && typeof item === 'object' && 'id' in item) {
    const id = (item as { id: unknown }).id
    if (typeof id === 'string') return { id }
  }
  return null
}

const cfg = {
  listPropertyKey: 'items',
  defaultPageSize: 7,
  parseRow: parseDemoRow,
}

/** Cubre ramas internas (`readOptionalFiniteNumber`, envelope vs array raíz vs JSON inválido). */
export const BordesPaginacion: Story = {
  play: async () => {
    const raizVacía = parseBffPaginatedList([], cfg)
    await expect(raizVacía.rows).toHaveLength(0)
    await expect(raizVacía.pageSize).toBe(1)

    const raízFiltraNull = parseBffPaginatedList([{ id: 'a' }, null, {}, 3], cfg)
    await expect(raízFiltraNull.rows).toEqual([{ id: 'a' }])
    await expect(raízFiltraNull.pageSize).toBe(1)

    const primerPlanoInválido = parseBffPaginatedList(undefined, cfg)
    await expect(primerPlanoInválido.rows).toHaveLength(0)
    await expect(primerPlanoInválido.pageSize).toBe(cfg.defaultPageSize)

    const listaNoEsArray = parseBffPaginatedList({ items: 'x', total: 2 } as Record<string, unknown>, cfg)
    await expect(listaNoEsArray.rows).toHaveLength(0)

    const totalExplícitoCeroFilasSi = parseBffPaginatedList(
      { items: [{ id: 'z' }], total: 0, pageSize: NaN as unknown as number } as Record<string, unknown>,
      cfg,
    )
    await expect(totalExplícitoCeroFilasSi.total).toBe(1)

    const pageYBSize = parseBffPaginatedList(
      {
        items: [],
        total: Infinity as unknown as number,
        page: -3,
        pageSize: 0,
      },
      cfg,
    )
    await expect(pageYBSize.total).toBe(0)
    await expect(pageYBSize.page).toBe(1)
    await expect(pageYBSize.pageSize).toBe(1)

    const pageSizeSirve = parseBffPaginatedList({ items: [], page: 40, pageSize: 13 }, cfg)
    await expect(pageSizeSirve.page).toBe(40)
    await expect(pageSizeSirve.pageSize).toBe(13)
  },
}
