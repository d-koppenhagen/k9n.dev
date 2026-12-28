import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ColorMixDemo } from './color-mix-demo';

const meta: Meta<ColorMixDemo> = {
  title: 'Demos/ColorMixDemo',
  component: ColorMixDemo,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<ColorMixDemo>;

export const Default: Story = {};
