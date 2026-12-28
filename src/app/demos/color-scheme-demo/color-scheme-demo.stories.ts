import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ColorSchemeDemo } from './color-scheme-demo';

const meta: Meta<ColorSchemeDemo> = {
  title: 'Demos/ColorSchemeDemo',
  component: ColorSchemeDemo,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<ColorSchemeDemo>;

export const Default: Story = {};
