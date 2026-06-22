import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'

import {
  DirectoryTableToolbar,
  type DirectoryTableToolbarProps,
} from '@/app/components/table/DirectoryTableToolbar'

function Demo(props: Partial<DirectoryTableToolbarProps> & { searchValue?: string; statusValue?: string }) {
  const theme = useTheme()
  const { searchValue = '', statusValue = 'all', ...rest } = props

  return (
    <DirectoryTableToolbar
      loaded
      fetching={false}
      onRefresh={fn()}
      refreshLabel="Refresh"
      nc={theme.stitch.namedColors}
      search={{
        value: searchValue,
        onChange: fn(),
        placeholder: 'Search by title…',
        ariaLabel: 'Search products by title',
        clearAria: 'Clear search',
      }}
      select={{
        value: statusValue,
        onChange: fn(),
        label: 'Status',
        ariaLabel: 'Filter by status',
        options: [
          { value: 'all', label: 'All' },
          { value: 'confirmed', label: 'Confirmed' },
        ],
      }}
      {...rest}
    />
  )
}

const meta = {
  title: 'Bazaar/DirectoryTableToolbar',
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

export const ConBusquedaYEstado: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('searchbox', { name: /search products by title/i })).toBeInTheDocument()
    await userEvent.click(await canvas.findByRole('combobox', { name: /^status$/i }))
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: /^confirmed$/i }))
    await userEvent.click(canvas.getByRole('button', { name: /^refresh$/i }))
  },
}

export const SoloBusqueda: Story = {
  render: () => <Demo select={undefined} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
  },
}

export const Loading: Story = {
  render: () => <Demo loaded={false} fetching />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: /^refresh$/i })).toBeDisabled()
  },
}
