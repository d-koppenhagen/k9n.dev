import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ContrastColorDemo } from './contrast-color-demo';

const meta: Meta<ContrastColorDemo> = {
  title: 'Demos/ContrastColorDemo',
  component: ContrastColorDemo,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<ContrastColorDemo>;

export const Default: Story = {};
