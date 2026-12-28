import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Comments } from './comments';

const meta: Meta<Comments> = {
  title: 'Components/Comments',
  component: Comments,
  tags: ['autodocs'],
  args: { slug: 'example-post' },
};

export default meta;
type Story = StoryObj<Comments>;

/** Renders nothing until `repoId` and `categoryId` are set in `giscus.config.ts`. */
export const Default: Story = {};
