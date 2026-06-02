import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent } from 'storybook/test'

import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'

import type { ProductsTableToolbarProps } from '@/app/components/table/product-table/ui/ProductsTableToolbar'
import { ProductsTableToolbar } from '@/app/components/table/product-table/ui/ProductsTableToolbar'

function Demo(props: Partial<ProductsTableToolbarProps>) {
  const theme = useTheme()
  return (
    <ProductsTableToolbar
      loaded
      fetching={false}
      filter="all"
      onFilter={fn()}
      onRefresh={fn()}
      nc={theme.stitch.namedColors}
      {...props}
    />
  )
}

const meta = {
  title: 'Bazaar/ProductsTableToolbar',
  component: Demo,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ bgcolor: 'background.default', minHeight: '40vh', p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /status: all/i })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /^active$/i }))
    await userEvent.click(canvas.getByRole('button', { name: /^disabled$/i }))
    await userEvent.click(canvas.getByRole('button', { name: /out of stock/i }))
    await userEvent.click(canvas.getByRole('button', { name: /^refresh$/i }))
  },
}

export const Loading: Story = {
  render: () => <Demo loaded={false} fetching />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^refresh$/i })).toBeDisabled()
  },
}
