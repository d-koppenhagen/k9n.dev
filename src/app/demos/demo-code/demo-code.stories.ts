import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DemoCode } from './demo-code';

const meta: Meta<DemoCode> = {
  title: 'Demos/DemoCode',
  component: DemoCode,
  tags: ['autodocs'],
};
export default meta;
type Story = StoryObj<DemoCode>;

export const Default: Story = {
  args: {
    code: 'background: #ffd800;\ncolor: contrast-color(#ffd800);',
  },
};

export const Long: Story = {
  args: {
    code: `@media (prefers-reduced-motion: reduce) {
  .panel {
    animation: none; /* a very long comment that makes this line overflow the container and scroll horizontally */
  }
}`,
  },
};
