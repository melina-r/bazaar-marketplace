import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { Button } from '@/app/components/Button'

const meta = {
  title: "Bazaar/Button",
  component: Button,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    backgroundColor: { control: "color" },
    primary: { control: "boolean" },
    size: { control: "select", options: ["small", "medium", "large"] },
  },
  args: { onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    primary: true,
    label: "Button",
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Button" }));
    await expect(args.onClick).toHaveBeenCalled();
  },
};

export const Secondary: Story = {
  args: {
    label: "Button",
  },
};

export const Large: Story = {
  args: {
    size: "large",
    label: "Button",
  },
};

export const Small: Story = {
  args: {
    size: "small",
    label: "Button",
  },
};

/** Cubre la rama `sx` cuando `backgroundColor` está definido (umbral de branches en cobertura). */
export const CustomBackground: Story = {
  args: {
    label: "Con fondo",
    backgroundColor: "#90caf9",
  },
};

/** Con MUI sin `enableCssLayer`, Emotion inyecta fuera de `@layer`: las utilidades en el mismo root que el botón no ganan al componente; el contenedor demuestra Tailwind activo. */
export const TailwindUtility: Story = {
  decorators: [
    (Story) => (
      <div className="rounded-lg bg-zinc-100 p-6 shadow-lg dark:bg-zinc-900">
        <Story />
      </div>
    ),
  ],
  args: {
    primary: true,
    label: "Botón MUI dentro de card Tailwind",
  },
};
