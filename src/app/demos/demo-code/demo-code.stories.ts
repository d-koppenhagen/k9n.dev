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
    tokens: [
      { text: 'color', kind: 'prop' },
      { text: ': ', kind: 'plain' },
      { text: 'contrast-color', kind: 'fn' },
      { text: '(', kind: 'plain' },
      { text: '#ffd800', kind: 'num' },
      { text: ');', kind: 'plain' },
    ],
  },
};
