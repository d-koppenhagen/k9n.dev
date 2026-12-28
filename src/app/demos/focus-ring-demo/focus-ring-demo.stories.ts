import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FocusRingDemo } from './focus-ring-demo';

const meta: Meta<FocusRingDemo> = {
  title: 'Demos/FocusRingDemo',
  component: FocusRingDemo,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<FocusRingDemo>;

export const Default: Story = {};
