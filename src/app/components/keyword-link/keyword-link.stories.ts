import type { Meta, StoryObj } from '@storybook/angular-vite';
import { KeywordLink } from './keyword-link';

const meta: Meta<KeywordLink> = {
  title: 'Components/KeywordLink',
  component: KeywordLink,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<KeywordLink>;

export const Default: Story = {
  args: {
    text: 'Angular',
    link: '/blog',
    queryParams: { tags: 'Angular' },
  },
};

export const WithAccessibleLabel: Story = {
  args: {
    text: 'Angular',
    link: '/blog',
    queryParams: { tags: 'Angular' },
    ariaLabel: 'Beiträge filtern nach: Angular',
    title: 'Beiträge filtern nach: Angular',
  },
};

export const LongText: Story = {
  args: {
    text: 'Progressive Web Applications',
    link: '/blog',
  },
};
