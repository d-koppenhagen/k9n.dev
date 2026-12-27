import type { ContentNode } from '../../models/content-node.model';
import { tabsFromNodes } from './tabs-from-nodes';

describe('tabsFromNodes', () => {
  it('maps Tab nodes to tabs and joins their html', () => {
    const children: ContentNode[] = [
      {
        type: 'component',
        component: 'Tab',
        props: { label: 'A', id: 'a' },
        children: [
          { type: 'html', html: '<p>1</p>' },
          { type: 'html', html: '<p>2</p>' },
        ],
      },
      { type: 'component', component: 'Tab', props: { label: 'B', id: 'b' }, children: [] },
    ];
    expect(tabsFromNodes(children)).toEqual([
      { label: 'A', id: 'a', html: '<p>1</p><p>2</p>' },
      { label: 'B', id: 'b', html: '' },
    ]);
  });

  it('ignores html nodes and other components', () => {
    const children: ContentNode[] = [
      { type: 'html', html: '<p>x</p>' },
      { type: 'component', component: 'Other', props: {}, children: [] },
    ];
    expect(tabsFromNodes(children)).toEqual([]);
  });

  it('falls back to generated label and id', () => {
    const children: ContentNode[] = [{ type: 'component', component: 'Tab', props: {}, children: [] }];
    expect(tabsFromNodes(children)).toEqual([{ label: 'Tab 1', id: 'tab-0', html: '' }]);
  });
});
