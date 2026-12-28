import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FutureFeature } from './future-feature';

const meta: Meta<FutureFeature> = {
  title: 'Demos/FutureFeature',
  component: FutureFeature,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<FutureFeature>;

export const Experimental: Story = {
  args: {
    title: 'contrast-color()',
    status: 'experimental',
    href: 'https://developer.mozilla.org/en-US/docs/Web/CSS/contrast-color',
    children: [{ type: 'html', html: '<p>Picks black or white text for a background color.</p>' }],
  },
};

export const Baseline: Story = {
  args: { ...Experimental.args, title: 'light-dark()', status: 'baseline' },
};
