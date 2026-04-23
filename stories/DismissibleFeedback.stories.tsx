import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Portal from '@mui/material/Portal'
import Slide from '@mui/material/Slide'
import { useTheme } from '@mui/material/styles'

import type { DismissibleFeedbackProps } from '@/app/components/DismissibleFeedback'
import { DismissibleFeedback } from '@/app/components/DismissibleFeedback'

const meta = {
  title: 'Bazaar/DismissibleFeedback',
  component: DismissibleFeedback,
  parameters: { layout: 'centered' },
  argTypes: {
    autoHideAfterMs: {
      control: { type: 'number', min: 0, step: 500 },
      description: '0 = sin auto-cierre (solo botón cerrar).',
    },
  },
  decorators: [
    (Story) => (
      <Box sx={{ width: 'min(100%, 520px)', p: 2, bgcolor: 'background.default' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof DismissibleFeedback>

export default meta
type Story = StoryObj<typeof meta>

/** Solo lectura visual: el `play` no cierra el aviso. */
const playSoloVisible = async (canvasElement: HTMLElement, role: 'alert' | 'status', name: RegExp) => {
  const canvas = within(canvasElement)
  await expect(canvas.getByRole(role, { name })).toBeInTheDocument()
  await expect(canvas.getByRole('button', { name: /cerrar aviso/i })).toBeInTheDocument()
}

export const Error: Story = {
  args: {
    variant: 'error',
    title: 'Aviso de moderación',
    description:
      'Los productos marcados en coral fueron restringidos por infringir términos de calidad.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'alert', /aviso de moderación/i)
  },
}

export const Info: Story = {
  args: {
    variant: 'info',
    title: 'Novedades del catálogo',
    description: 'Podés filtrar por estado o actualizar la lista para ver los últimos cambios.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'status', /novedades del catálogo/i)
  },
}

export const Success: Story = {
  args: {
    variant: 'success',
    title: 'Cambios guardados',
    description: 'La publicación quedó actualizada correctamente.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'status', /cambios guardados/i)
  },
}

export const SoloTitulo: Story = {
  args: {
    variant: 'info',
    title: 'Sin descripción',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /^sin descripción$/i, level: 3 })).toBeInTheDocument()
    await expect(canvas.getByRole('status', { name: /sin descripción/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /cerrar aviso/i })).toBeInTheDocument()
  },
}

function ControlledDemo() {
  const [open, setOpen] = useState(true)
  return (
    <Box>
      <DismissibleFeedback
        variant="info"
        title="Panel sincronizado"
        description="Este aviso está controlado por el contenedor."
        open={open}
        onClose={() => setOpen(false)}
      />
      <Box aria-live="polite" sx={{ mt: 2, typography: 'body2', color: 'text.secondary' }}>
        {open ? 'Visible' : 'Oculto'}
      </Box>
    </Box>
  )
}

export const Controlado: Story = {
  args: {
    variant: 'info',
    title: 'Panel sincronizado',
  },
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Visible')).toBeInTheDocument()
    await expect(canvas.getByRole('status', { name: /panel sincronizado/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /cerrar aviso/i })).toBeInTheDocument()
  },
}

/** Interacción: aquí sí se prueba el cierre (modo no controlado). */
export const InteraccionCierra: Story = {
  name: 'Interacción · cerrar (no controlado)',
  args: {
    variant: 'error',
    title: 'Probar cierre',
    description: 'Esta historia ejecuta el click en Cerrar al correr tests.',
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('alert', { name: /probar cierre/i })
    await expect(region).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /cerrar aviso/i }))
    await expect(args.onClose).toHaveBeenCalled()
    await expect(canvas.queryByRole('alert', { name: /probar cierre/i })).not.toBeInTheDocument()
  },
}

/** Interacción: cierre en modo controlado. */
export const InteraccionControlado: Story = {
  name: 'Interacción · cerrar (controlado)',
  args: {
    variant: 'info',
    title: 'Panel sincronizado',
  },
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Visible')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /cerrar aviso/i }))
    await expect(await canvas.findByText('Oculto')).toBeInTheDocument()
    await expect(canvas.queryByRole('status', { name: /panel sincronizado/i })).not.toBeInTheDocument()
  },
}

function CornerToastDemo({
  variant,
  title,
  description,
  autoHideAfterMs = 0,
}: Pick<DismissibleFeedbackProps, 'variant' | 'title' | 'description' | 'autoHideAfterMs'>) {
  const theme = useTheme()
  const [toastOpen, setToastOpen] = useState(false)

  return (
    <>
      <Box sx={{ p: 2 }}>
        <Button variant="contained" onClick={() => setToastOpen(true)}>
          Mostrar aviso
        </Button>
      </Box>
      <Portal>
        {toastOpen ? (
          <Slide appear direction="up" in timeout={420}>
            <Box
              sx={{
                position: 'fixed',
                bottom: 24,
                right: 24,
                width: 'min(100vw - 48px, 520px)',
                zIndex: theme.zIndex.snackbar,
              }}
            >
              <DismissibleFeedback
                variant={variant}
                title={title}
                description={description}
                autoHideAfterMs={autoHideAfterMs}
                onClose={() => setToastOpen(false)}
              />
            </Box>
          </Slide>
        ) : null}
      </Portal>
    </>
  )
}

/** Botón que abre el aviso fijo abajo a la derecha, entrando desde abajo (`Slide`). */
export const EsquinaInferiorDerecha: Story = {
  name: 'Demo · esquina inferior derecha',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    variant: 'info',
    title: 'Aviso desde la esquina',
    description: 'Entró desde abajo. Con auto-cierre en 0 ms solo podés cerrar con la X.',
    autoHideAfterMs: 0,
  },
  render: (args) => (
    <CornerToastDemo
      variant={args.variant}
      title={args.title}
      description={args.description}
      autoHideAfterMs={args.autoHideAfterMs}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const doc = within(canvasElement.ownerDocument.body)
    await userEvent.click(canvas.getByRole('button', { name: /mostrar aviso/i }))
    await expect(await doc.findByRole('status', { name: /aviso desde la esquina/i }, { timeout: 2000 })).toBeInTheDocument()
    await expect(doc.getByRole('button', { name: /cerrar aviso/i })).toBeInTheDocument()
  },
}

/** Auto-cierre tras N ms (sin click en cerrar). */
export const InteraccionAutoOculta: Story = {
  name: 'Interacción · auto-cierre',
  args: {
    variant: 'success',
    title: 'Se cierra sola',
    description: 'En unos instantes desaparece sola.',
    autoHideAfterMs: 900,
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /se cierra sola/i })).toBeInTheDocument()
    await waitFor(() => expect(args.onClose).toHaveBeenCalled(), { timeout: 3000 })
    await waitFor(() => expect(canvas.queryByRole('status', { name: /se cierra sola/i })).not.toBeInTheDocument(), {
      timeout: 3000,
    })
  },
}
