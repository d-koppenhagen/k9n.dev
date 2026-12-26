import type { Meta, StoryObj } from '@storybook/angular-vite';
import { TableOfContents, type Heading } from './table-of-contents';

type RailArgs = TableOfContents & { readerProgress: number };

const sampleHeadings: Heading[] = [
  { id: 'introduction', text: 'Introduction', level: 2 },
  { id: 'getting-started', text: 'Getting Started', level: 2 },
  { id: 'installation', text: 'Installation', level: 3 },
  { id: 'configuration', text: 'Configuration', level: 3 },
  { id: 'core-concepts', text: 'Core Concepts', level: 2 },
  { id: 'components', text: 'Components', level: 3 },
  { id: 'services', text: 'Services', level: 3 },
  { id: 'advanced-usage', text: 'Advanced Usage', level: 2 },
  { id: 'performance-tips', text: 'Performance Tips', level: 3 },
  { id: 'conclusion', text: 'Conclusion', level: 2 },
];

const meta: Meta<TableOfContents> = {
  title: 'Components/TableOfContents',
  component: TableOfContents,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<TableOfContents>;

export const Default: Story = {
  args: {
    headings: sampleHeadings,
  },
};

export const FewHeadings: Story = {
  args: {
    headings: [
      { id: 'overview', text: 'Overview', level: 2 },
      { id: 'details', text: 'Details', level: 3 },
      { id: 'summary', text: 'Summary', level: 2 },
    ],
  },
};

export const Empty: Story = {
  args: {
    headings: [],
  },
};

/**
 * Rail morph as driven by ArticleDetailLayout while the article title scrolls
 * out of view. Drag `readerProgress` from 0 (card) to 1 (rail); hover or focus
 * the rail to expand it again. See Layouts/ArticleDetailLayout › Reader Mode
 * for the real scroll-driven version.
 */
export const RailMorph: StoryObj<RailArgs> = {
  args: {
    headings: sampleHeadings,
    readerProgress: 1,
  },
  argTypes: {
    readerProgress: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
  },
  render: (args) => ({
    props: args,
    template: `
      <div [style.--reader-progress]="readerProgress" style="max-width: 280px; margin-inline-start: auto;">
        <app-table-of-contents [headings]="headings" />
      </div>
    `,
  }),
};
