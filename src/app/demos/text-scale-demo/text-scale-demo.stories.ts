import type { Meta, StoryObj } from '@storybook/angular-vite';
import { TextScaleDemo } from './text-scale-demo';

const meta: Meta<TextScaleDemo> = {
  title: 'Demos/TextScaleDemo',
  component: TextScaleDemo,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<TextScaleDemo>;

export const Default: Story = {};
