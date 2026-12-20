import { userEvent, within } from 'storybook/test'

type StoryCanvas = ReturnType<typeof within>

export async function selectProductStatusFilter(
  canvasElement: HTMLElement,
  canvas: StoryCanvas,
  optionName: RegExp,
) {
  const doc = within(canvasElement.ownerDocument.body)
  await userEvent.click(await canvas.findByRole('combobox', { name: /^status$/i }))
  await userEvent.click(await doc.findByRole('option', { name: optionName }))
}

export async function selectOrderStatusFilter(
  canvasElement: HTMLElement,
  canvas: StoryCanvas,
  optionName: RegExp,
) {
  const doc = within(canvasElement.ownerDocument.body)
  await userEvent.click(await canvas.findByRole('combobox', { name: /^status$/i }))
  await userEvent.click(await doc.findByRole('option', { name: optionName }))
}
