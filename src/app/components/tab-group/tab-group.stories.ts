import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { TabGroup, TabItem } from './tab-group';
import { TabPanelContent } from './tab-panel-content';

const tabs: TabItem[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'details', label: 'Details' },
  { value: 'reviews', label: 'Reviews' },
];

const template = `
  <app-tab-group [tabs]="tabs" [label]="label" [selectionMode]="selectionMode" [selected]="selected">
    <ng-template appTabPanel="overview">
      <h3>Overview</h3>
      <p>A short summary of the topic. Use the arrow keys to move between the tabs.</p>
    </ng-template>
    <ng-template appTabPanel="details">
      <h3>Details</h3>
      <p>Home and End jump to the first and last tab. Tab moves focus into the panel.</p>
    </ng-template>
    <ng-template appTabPanel="reviews">
      <h3>Reviews</h3>
      <p>The highlight glides to the active tab and flares into the panel below.</p>
    </ng-template>
  </app-tab-group>
`;

const meta: Meta<TabGroup> = {
  title: 'Components/TabGroup',
  component: TabGroup,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [TabGroup, TabPanelContent] })],
  args: {
    tabs,
    label: 'Product information',
    selectionMode: 'follow',
  },
  argTypes: {
    selectionMode: { control: 'inline-radio', options: ['follow', 'explicit'] },
  },
  render: (args) => ({ props: args, template }),
};

export default meta;
type Story = StoryObj<TabGroup>;

/** Automatic activation: arrow keys select the focused tab. */
export const Default: Story = {};

/** Manual activation: arrow keys move focus, Enter or Space selects. */
export const ManualActivation: Story = {
  args: { selectionMode: 'explicit' },
};

export const PreselectedTab: Story = {
  args: { selected: 'details' },
};

export const WithDisabledTab: Story = {
  args: {
    tabs: [
      { value: 'overview', label: 'Overview' },
      { value: 'details', label: 'Details', disabled: true },
      { value: 'reviews', label: 'Reviews' },
    ],
  },
};

/** Many tabs scroll horizontally instead of overflowing the page. */
export const ManyTabs: Story = {
  args: {
    tabs: [
      ...tabs,
      { value: 'a', label: 'Specifications' },
      { value: 'b', label: 'Accessories' },
      { value: 'c', label: 'Shipping and returns' },
      { value: 'd', label: 'Frequently asked questions' },
    ],
  },
};
