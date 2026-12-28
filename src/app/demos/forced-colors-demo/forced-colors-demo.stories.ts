import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ForcedColorsDemo } from './forced-colors-demo';
const meta: Meta<ForcedColorsDemo> = {
  title: 'Demos/ForcedColorsDemo',
  component: ForcedColorsDemo,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<ForcedColorsDemo>;
export const Default: Story = {};
