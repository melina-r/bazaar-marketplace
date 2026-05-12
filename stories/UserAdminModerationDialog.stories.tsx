import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import React from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

import {
  UserAdminModerationDialog,
  type UserAdminModerationMode,
} from '@/app/components/table/user-table/UserAdminModerationDialog'

function DialogHarness({
  mode,
  initialOpen = true,
  loading = false,
  onClose: onCloseSpy = fn(),
  onConfirm: onConfirmSpy = fn(),
}: {
  mode: UserAdminModerationMode
  initialOpen?: boolean
  loading?: boolean
  onClose?: () => void
  onConfirm?: () => void
}) {
  const [open, setOpen] = React.useState(initialOpen)
  const handleClose = () => {
    onCloseSpy()
    setOpen(false)
  }
  const handleConfirm = () => {
    onConfirmSpy()
    setOpen(false)
  }
  return (
    <Box sx={{ p: 2 }}>
      <Button type="button" onClick={() => setOpen(true)}>
        Abrir diálogo
      </Button>
      <UserAdminModerationDialog
        open={open}
        userFullName="Laura Mitre"
        mode={mode}
        loading={loading}
        onClose={handleClose}
        onConfirm={handleConfirm}
      />
    </Box>
  )
}

const meta = {
  title: 'Bazaar/Usuarios/Moderación admin (diálogo)',
  component: DialogHarness,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DialogHarness>

export default meta
type Story = StoryObj<typeof meta>

export const Bloquear: Story = {
  args: { mode: 'block', onClose: fn(), onConfirm: fn() },
  play: async ({ args, canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)

    await expect(await doc.findByRole('dialog', { name: /bloquear usuario/i })).toBeInTheDocument()
    await userEvent.click(doc.getByRole('button', { name: /^cancelar$/i }))
    await expect(args.onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })

    const abrirDialogo = () => doc.getByRole('button', { name: /abrir diálogo/i, hidden: true })

    await userEvent.click(abrirDialogo())
    await userEvent.click(doc.getByRole('button', { name: /^cerrar$/i }))
    await expect(args.onClose).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })

    await userEvent.click(abrirDialogo())
    const backdrop = canvasElement.ownerDocument.querySelector('.MuiBackdrop-root')
    if (!(backdrop instanceof HTMLElement)) throw new Error('No se encontró el backdrop del modal.')
    await userEvent.click(backdrop)
    await expect(args.onClose).toHaveBeenCalledTimes(3)
    await waitFor(() => expect(doc.queryByRole('dialog')).not.toBeInTheDocument(), { timeout: 4000 })

    await userEvent.click(abrirDialogo())
    await userEvent.click(doc.getByRole('button', { name: /^bloquear$/i }))
    await expect(args.onConfirm).toHaveBeenCalledTimes(1)
  },
}

export const Desbloquear: Story = {
  args: { mode: 'activate' },
  play: async ({ canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)
    await expect(await doc.findByRole('dialog', { name: /desbloquear usuario/i })).toBeInTheDocument()
    await expect(doc.getByRole('button', { name: /^desbloquear$/i })).toBeInTheDocument()
  },
}

export const Cargando: Story = {
  args: { mode: 'block', loading: true },
  play: async ({ canvasElement }) => {
    const doc = within(canvasElement.ownerDocument.body)
    const dialog = await doc.findByRole('dialog')
    await expect(within(dialog).getByRole('button', { name: /^cancelar$/i })).toBeDisabled()
    await expect(within(dialog).getByRole('button', { name: /^cerrar$/i })).toBeDisabled()
    await expect(within(dialog).getByRole('button', { name: /procesando/i })).toBeDisabled()
    await expect(dialog).toBeInTheDocument()
  },
}
