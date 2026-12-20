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
      description: '0 = no auto-dismiss (close button only).',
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

/** Visual-only: the `play` does not dismiss the notice. */
const playSoloVisible = async (canvasElement: HTMLElement, role: 'alert' | 'status', name: RegExp) => {
  const canvas = within(canvasElement)
  await expect(canvas.getByRole(role, { name })).toBeInTheDocument()
  await expect(canvas.getByRole('button', { name: /dismiss notice/i })).toBeInTheDocument()
}

export const Error: Story = {
  args: {
    variant: 'error',
    title: 'Moderation notice',
    description: 'Products marked in coral were restricted for quality policy violations.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'alert', /moderation notice/i)
  },
}

export const Info: Story = {
  args: {
    variant: 'info',
    title: 'Catalog updates',
    description: 'You can filter by status or refresh the list to see the latest changes.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'status', /catalog updates/i)
  },
}

export const Success: Story = {
  args: {
    variant: 'success',
    title: 'Changes saved',
    description: 'The listing was updated successfully.',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    await playSoloVisible(canvasElement, 'status', /changes saved/i)
  },
}

export const SoloTitulo: Story = {
  args: {
    variant: 'info',
    title: 'No description',
    onClose: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: /^no description$/i, level: 3 })).toBeInTheDocument()
    await expect(canvas.getByRole('status', { name: /no description/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /dismiss notice/i })).toBeInTheDocument()
  },
}

function ControlledDemo() {
  const [open, setOpen] = useState(true)
  return (
    <Box>
      <DismissibleFeedback
        variant="info"
        title="Panel synced"
        description="This notice is controlled by the container."
        open={open}
        onClose={() => setOpen(false)}
      />
      <Box aria-live="polite" sx={{ mt: 2, typography: 'body2', color: 'text.secondary' }}>
        {open ? 'Visible' : 'Hidden'}
      </Box>
    </Box>
  )
}

export const Controlado: Story = {
  args: {
    variant: 'info',
    title: 'Panel synced',
  },
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Visible')).toBeInTheDocument()
    await expect(canvas.getByRole('status', { name: /panel synced/i })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: /dismiss notice/i })).toBeInTheDocument()
  },
}

/** Interaction: tests dismiss in uncontrolled mode. */
export const InteraccionCierra: Story = {
  name: 'Interaction · dismiss (uncontrolled)',
  args: {
    variant: 'error',
    title: 'Test dismiss',
    description: 'This story clicks Dismiss when tests run.',
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('alert', { name: /test dismiss/i })
    await expect(region).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /dismiss notice/i }))
    await expect(args.onClose).toHaveBeenCalled()
    await expect(canvas.queryByRole('alert', { name: /test dismiss/i })).not.toBeInTheDocument()
  },
}

/** Interaction: dismiss in controlled mode. */
export const InteraccionControlado: Story = {
  name: 'Interaction · dismiss (controlled)',
  args: {
    variant: 'info',
    title: 'Panel synced',
  },
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Visible')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: /dismiss notice/i }))
    await expect(await canvas.findByText('Hidden')).toBeInTheDocument()
    await expect(canvas.queryByRole('status', { name: /panel synced/i })).not.toBeInTheDocument()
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
          Show notice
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

/** Button opens a fixed bottom-right notice entering from below (`Slide`). */
export const EsquinaInferiorDerecha: Story = {
  name: 'Demo · bottom-right corner',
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
    title: 'Corner notice',
    description: 'Entered from below. With auto-dismiss at 0 ms you can only close with the X.',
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
    await userEvent.click(canvas.getByRole('button', { name: /show notice/i }))
    await expect(await doc.findByRole('status', { name: /corner notice/i }, { timeout: 2000 })).toBeInTheDocument()
    await expect(doc.getByRole('button', { name: /dismiss notice/i })).toBeInTheDocument()
  },
}

/** Auto-dismiss after N ms (no dismiss click). */
export const InteraccionAutoOculta: Story = {
  name: 'Interaction · auto-dismiss',
  args: {
    variant: 'success',
    title: 'Auto-dismisses',
    description: 'It will disappear in a moment.',
    autoHideAfterMs: 900,
    onClose: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status', { name: /auto-dismisses/i })).toBeInTheDocument()
    await waitFor(() => expect(args.onClose).toHaveBeenCalled(), { timeout: 3000 })
    await waitFor(() => expect(canvas.queryByRole('status', { name: /auto-dismisses/i })).not.toBeInTheDocument(), {
      timeout: 3000,
    })
  },
}
