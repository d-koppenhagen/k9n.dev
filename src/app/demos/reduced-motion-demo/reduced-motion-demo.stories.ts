import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ReducedMotionDemo } from './reduced-motion-demo';
const meta: Meta<ReducedMotionDemo> = {
  title: 'Demos/ReducedMotionDemo',
  component: ReducedMotionDemo,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<ReducedMotionDemo>;
export const Default: Story = {};
