import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, within } from 'storybook/test'

import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { MobileRecordCard } from '@/app/components/table/MobileRecordCard'

const meta = {
  title: 'Bazaar/Tables/MobileRecordCard',
  component: MobileRecordCard,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof MobileRecordCard>

export default meta
type Story = StoryObj<typeof meta>

export const Completa: Story = {
  args: {
    header: (
      <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
        <Typography sx={{ fontWeight: 800 }}>Laura Mitre</Typography>
        <Chip label="Active" size="small" color="success" />
      </Stack>
    ),
    fields: [
      { label: 'User ID', value: 'LZ56RvofSESD…', stacked: true },
      { label: 'Email', value: 'laura.mitre@bazaar.test', stacked: true },
      { label: 'DNI', value: '30123456' },
      { label: 'Joined', value: '1 Jun 2023' },
    ],
    actions: <Button fullWidth variant="outlined" onClick={fn()}>View detail</Button>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Laura Mitre')).toBeInTheDocument()
    await expect(canvas.getByText('User ID')).toBeInTheDocument()
    await expect(canvas.getByText('laura.mitre@bazaar.test')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /view detail/i }))
  },
}

/** Sin campos ni acciones: solo cabecera. */
export const SoloCabecera: Story = {
  args: {
    header: <Typography sx={{ fontWeight: 800 }}>Registro mínimo</Typography>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Registro mínimo')).toBeInTheDocument()
  },
}
