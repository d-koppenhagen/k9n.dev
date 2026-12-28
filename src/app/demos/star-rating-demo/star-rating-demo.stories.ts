import type { Meta, StoryObj } from '@storybook/angular-vite';
import { StarRatingDemo } from './star-rating-demo';

const meta: Meta<StarRatingDemo> = {
  title: 'Demos/StarRatingDemo',
  component: StarRatingDemo,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<StarRatingDemo>;

export const Default: Story = {};
