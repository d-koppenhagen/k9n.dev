import { segmentsToNodes } from './segments-to-nodes';

describe('segmentsToNodes', () => {
  it('maps html and tabs segments', () => {
    expect(
      segmentsToNodes([
        { type: 'html', html: '<p>a</p>' },
        { type: 'tabs', toc: true, tabs: [{ label: 'L', id: 'l', html: '<p>x</p>' }] },
      ]),
    ).toEqual([
      { type: 'html', html: '<p>a</p>' },
      {
        type: 'component',
        component: 'TabGroup',
        props: { toc: true },
        children: [{ type: 'component', component: 'Tab', props: { label: 'L', id: 'l' }, children: [{ type: 'html', html: '<p>x</p>' }] }],
      },
    ]);
  });
});
