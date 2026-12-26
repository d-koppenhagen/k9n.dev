import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Keywords } from './keywords';
import { KeywordLinkOptions } from '../keyword-link/keyword-link';

const toKeywords = (texts: string[]): KeywordLinkOptions[] =>
  texts.map((text) => ({
    text,
    link: '/blog',
    queryParams: { tags: text },
    ariaLabel: `Beiträge filtern nach: ${text}`,
    title: `Beiträge filtern nach: ${text}`,
  }));

const meta: Meta<Keywords> = {
  title: 'Components/Keywords',
  component: Keywords,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<Keywords>;

export const Default: Story = {
  args: {
    ariaLabel: 'Schlagwörter',
    keywords: toKeywords(['Angular', 'TypeScript', 'Accessibility']),
  },
};

export const ManyKeywords: Story = {
  args: {
    ariaLabel: 'Schlagwörter',
    keywords: toKeywords(['Angular', 'TypeScript', 'Signals', 'Accessibility', 'i18n', 'Storybook', 'Testing', 'CSS', 'Performance']),
  },
};

export const Empty: Story = {
  args: {
    ariaLabel: 'Schlagwörter',
    keywords: [],
  },
};
