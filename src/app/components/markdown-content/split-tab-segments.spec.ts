import { splitTabSegments } from './split-tab-segments';

const group = (...tabs: [string, string][]) => groupWith('', ...tabs);
const groupWith = (flag: string, ...tabs: [string, string][]) =>
  `<!--tabs-start${flag}-->\n${tabs
    .map(([label, html]) => `<!--tab:${encodeURIComponent(label)}:${encodeURIComponent(label.toLowerCase().replace(/\W+/g, '-'))}-->\n${html}`)
    .join('')}<!--tabs-end-->\n`;

describe('splitTabSegments', () => {
  it('returns a single html segment when there are no markers', () => {
    expect(splitTabSegments('<p>Hi</p>')).toEqual([{ type: 'html', html: '<p>Hi</p>' }]);
    expect(splitTabSegments('')).toEqual([{ type: 'html', html: '' }]);
  });

  it('splits html, tabs and html', () => {
    const html = `<p>Before</p>${group(['HTML', '<pre>a</pre>\n'], ['JS & CSS', '<pre>b</pre>\n'])}<p>After</p>`;
    expect(splitTabSegments(html)).toEqual([
      { type: 'html', html: '<p>Before</p>' },
      {
        type: 'tabs',
        toc: false,
        tabs: [
          { label: 'HTML', id: 'html', html: '<pre>a</pre>' },
          { label: 'JS & CSS', id: 'js-css', html: '<pre>b</pre>' },
        ],
      },
      { type: 'html', html: '\n<p>After</p>' },
    ]);
  });

  it('handles several groups and groups at the edges', () => {
    const segments = splitTabSegments(group(['A', '<pre>1</pre>']) + group(['B', '<pre>2</pre>']));
    expect(segments.map((segment) => segment.type)).toEqual(['tabs', 'tabs']);
  });

  it('decodes encoded labels and tolerates invalid encoding', () => {
    const html = '<!--tabs-start--><!--tab:%E0%A4%A--><pre>x</pre><!--tabs-end-->';
    expect(splitTabSegments(html)).toEqual([
      { type: 'tabs', toc: false, tabs: [{ label: '%E0%A4%A', id: 'tab-0', html: '<pre>x</pre>' }] },
    ]);
  });

  it('keeps a start marker without an end marker as plain html', () => {
    const html = '<!--tabs-start--><!--tab:A--><pre>x</pre>';
    expect(splitTabSegments(html)).toEqual([{ type: 'html', html }]);
  });

  it('keeps a stray end marker as plain html', () => {
    const html = '<p>x</p><!--tabs-end-->';
    expect(splitTabSegments(html)).toEqual([{ type: 'html', html }]);
  });

  it('keeps a group without tab markers or with leading content as plain html', () => {
    for (const html of [
      '<!--tabs-start--><pre>x</pre><!--tabs-end-->',
      '<!--tabs-start--><p>lead</p><!--tab:A--><pre>x</pre><!--tabs-end-->',
    ]) {
      expect(splitTabSegments(html)).toEqual([{ type: 'html', html }]);
    }
  });

  it('degrades only the malformed group', () => {
    const bad = '<!--tabs-start--><!--tabs-end-->';
    const segments = splitTabSegments(`${bad}${group(['A', '<pre>1</pre>'])}`);
    expect(segments.map((segment) => segment.type)).toEqual(['html', 'tabs']);
  });
  it('keeps a stray duplicate start marker out of the tab panel', () => {
    const html = `<!--tabs-start-->${group(['A', '<pre>1</pre>'])}`;
    const segments = splitTabSegments(html);
    expect(segments).toEqual([
      { type: 'html', html: '<!--tabs-start-->' },
      { type: 'tabs', toc: false, tabs: [{ label: 'A', id: 'a', html: '<pre>1</pre>' }] },
    ]);
  });
  it('reads the toc flag and decodes ids', () => {
    const html = '<!--tabs-start:toc--><!--tab:Vue%203:vue-3--><p>x</p><!--tab:%C3%84:%C3%A4--><p>y</p><!--tabs-end-->';
    expect(splitTabSegments(html)).toEqual([
      {
        type: 'tabs',
        toc: true,
        tabs: [
          { label: 'Vue 3', id: 'vue-3', html: '<p>x</p>' },
          { label: 'Ä', id: 'ä', html: '<p>y</p>' },
        ],
      },
    ]);
  });
  it('falls back to an index based id for markers without id', () => {
    const html = '<!--tabs-start--><!--tab:A--><p>x</p><!--tab:B:--><p>y</p><!--tabs-end-->';
    const [segment] = splitTabSegments(html);
    expect(segment.type === 'tabs' && segment.tabs.map((tab) => tab.id)).toEqual(['tab-0', 'tab-1']);
  });
  it('keeps a stray toc start marker out of the tab panel', () => {
    const segments = splitTabSegments(`<!--tabs-start:toc-->${groupWith(':toc', ['A', '<p>1</p>'])}`);
    expect(segments.map((segment) => segment.type)).toEqual(['html', 'tabs']);
  });
});
