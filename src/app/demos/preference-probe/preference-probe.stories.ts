import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PreferenceProbe } from './preference-probe';
const meta: Meta<PreferenceProbe> = {
  title: 'Demos/PreferenceProbe',
  component: PreferenceProbe,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<PreferenceProbe>;
export const Default: Story = {};
