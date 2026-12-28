import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ContrastPreferenceDemo } from './contrast-preference-demo';
const meta: Meta<ContrastPreferenceDemo> = {
  title: 'Demos/ContrastPreferenceDemo',
  component: ContrastPreferenceDemo,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<ContrastPreferenceDemo>;
export const Default: Story = {};
