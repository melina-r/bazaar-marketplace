import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import { TablePaginationFooter } from '@/app/components/table/TablePaginationFooter'

const meta = {
  title: 'Bazaar/TablePaginationFooter',
  component: TablePaginationFooter,
  parameters: {
    layout: 'padded',
  },
  args: {
    shownCount: 4,
    totalCount: 128,
    itemLabel: 'usuarios',
    pageCount: 8,
    page: 1,
    onPageChange: fn(),
  },
} satisfies Meta<typeof TablePaginationFooter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText(/mostrando/i)).toHaveTextContent('Mostrando 4 de 128 usuarios')

    await userEvent.click(canvas.getByRole('button', { name: /go to page 2/i }))
    await expect(args.onPageChange).toHaveBeenCalled()
  },
}

export const Mobile: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
}

