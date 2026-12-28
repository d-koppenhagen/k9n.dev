import type { Meta, StoryObj } from '@storybook/angular-vite';
import { TextReflowDemo } from './text-reflow-demo';
const meta: Meta<TextReflowDemo> = {
  title: 'Demos/TextReflowDemo',
  component: TextReflowDemo,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<TextReflowDemo>;
export const Default: Story = {};
