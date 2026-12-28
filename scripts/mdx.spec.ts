import { describe, expect, it } from 'vitest';
import type { ComponentNode } from '../src/app/models/content-node.model';
import { renderMarkdown } from './markdown';
import { MdxError, renderMdx } from './mdx';

const run = (source: string) => renderMdx(source, { slug: 'post', file: 'post.mdx' });

describe('renderMdx', () => {
  it('should render tab-free content identically to renderMarkdown', async () => {
    const md = '## Title\n\nText with [link](https://example.com) and ![img](./a.png).\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```ts\nconst a = 1;\n```\n\n### Sub\n';
    const expected = await renderMarkdown(md, 'post');
    const result = await run(md);
    expect(result.nodes).toEqual([{ type: 'html', html: expected.html }]);
    expect(result.content).toBe(expected.html);
    expect(result.headings).toEqual(expected.headings);
  });

  it('should create component nodes for TabGroup with toc and Tab children', async () => {
    const { nodes } = await run('<TabGroup toc>\n<Tab label="A">\nText\n</Tab>\n<Tab label="B">\nOther\n</Tab>\n</TabGroup>\n');
    const group = nodes[0] as ComponentNode;
    expect(group.component).toBe('TabGroup');
    expect(group.props).toEqual({ toc: true });
    const tabs = group.children as ComponentNode[];
    expect(tabs.map((tab) => [tab.component, tab.props['label'], tab.props['id']])).toEqual([
      ['Tab', 'A', 'a'],
      ['Tab', 'B', 'b'],
    ]);
    expect(tabs[0].children).toEqual([{ type: 'html', html: expect.stringContaining('<p>Text</p>') }]);
  });

  it('should dedupe tab ids against headings and list toc tabs as level 3 in document order', async () => {
    const { nodes, headings } = await run('## A\n\n<TabGroup toc>\n<Tab label="A">\nx\n</Tab>\n</TabGroup>\n\n## B\n');
    const tab = (nodes[1] as ComponentNode).children[0] as ComponentNode;
    expect(tab.props['id']).toBe('a-1');
    expect(headings).toEqual([
      { id: 'a', text: 'A', level: 2 },
      { id: 'a-1', text: 'A', level: 3 },
      { id: 'b', text: 'B', level: 2 },
    ]);
  });

  it('should keep tabs of a group without toc out of the headings', async () => {
    const { headings } = await run('<TabGroup>\n<Tab label="A">\nx\n</Tab>\n</TabGroup>\n');
    expect(headings).toEqual([]);
  });

  it('should highlight code, keep mermaid and render gfm tables inside tabs', async () => {
    const { nodes } = await run(
      '<TabGroup>\n<Tab label="A">\n```ts\nconst a = 1;\n```\n\n```mermaid\ngraph TD\n```\n\n| a |\n|---|\n| 1 |\n</Tab>\n</TabGroup>\n',
    );
    const html = ((nodes[0] as ComponentNode).children[0] as ComponentNode).children[0];
    expect(html.type === 'html' && html.html).toContain('class="shiki');
    expect(html.type === 'html' && html.html).toContain('<pre class="mermaid">');
    expect(html.type === 'html' && html.html).toContain('<table>');
  });

  it('should flatten tabs to consecutive h4 sections in content', async () => {
    const { content } = await run('<TabGroup>\n<Tab label="A">\nx\n</Tab>\n<Tab label="B">\ny\n</Tab>\n</TabGroup>\n');
    expect(content).toBe('<h4>A</h4>\n<p>x</p>\n<h4>B</h4>\n<p>y</p>\n');
  });

  it('should accept literal prop expressions', async () => {
    const { nodes } = await run('<TabGroup toc={false}>\n<Tab label={"A"}>\nx\n</Tab>\n</TabGroup>\n');
    const group = nodes[0] as ComponentNode;
    expect(group.props).toEqual({ toc: false });
    expect((group.children[0] as ComponentNode).props['label']).toBe('A');
  });

  it('should pass Markdown children of a top-level FutureFeature as html nodes', async () => {
    const { nodes } = await run('<FutureFeature title="contrast-color()" status="progress" href="https://example.com">\nText with `code`\n</FutureFeature>\n');
    const feature = nodes[0] as ComponentNode;
    expect(feature.component).toBe('FutureFeature');
    expect(feature.props).toEqual({ title: 'contrast-color()', status: 'progress', href: 'https://example.com' });
    expect(feature.children).toEqual([{ type: 'html', html: expect.stringContaining('<code>code</code>') }]);
  });
  it('should create childless component nodes for the demos and reject children', async () => {
    const { nodes } = await run('<ContrastColorDemo />\n\n<TextScaleDemo />\n\n<ReducedMotionDemo />\n');
    expect(nodes.map((n) => (n as ComponentNode).component)).toEqual(['ContrastColorDemo', 'TextScaleDemo', 'ReducedMotionDemo']);
    await expect(run('<ReducedMotionDemo>\nText\n</ReducedMotionDemo>\n')).rejects.toBeInstanceOf(MdxError);
  });
  it('should require the title of FutureFeature', async () => {
    await expect(run('<FutureFeature>\nText\n</FutureFeature>\n')).rejects.toBeInstanceOf(MdxError);
  });
  it('should accept imports of whitelisted components and emit nothing for them', async () => {
    const { nodes } = await run("import { TabGroup, Tab } from '@k9n/components'\nimport Tab2 from './x'\n\nText\n").catch((e: unknown) => e as MdxError);
    expect(nodes).toBeUndefined();
    const ok = await run("import { TabGroup, Tab } from '@k9n/components'\n\nText\n");
    expect(ok.nodes).toEqual([{ type: 'html', html: '<p>Text</p>\n' }]);
  });

  it('should let lowercase html pass through', async () => {
    const { content } = await run('<div class="note">\n\nText\n\n</div>\n');
    expect(content).toContain('<div class="note">');
  });

  it('should render an empty TabGroup without children', async () => {
    const { nodes } = await run('<TabGroup>\n</TabGroup>\n');
    expect(nodes).toEqual([{ type: 'component', component: 'TabGroup', props: {}, children: [] }]);
  });

  describe('errors', () => {
    const cases: [string, string, RegExp][] = [
      ['unknown component', '<Foo />\n', /post\.mdx:1:1 Unknown component <Foo>.*TabGroup, .*FutureFeature, Tab/],
      ['unknown import', "import { Foo } from 'x'\n", /post\.mdx:1:1 Cannot import "Foo"/],
      ['export', 'export const a = 1\n', /post\.mdx:1:1 export is not supported/],
      ['expression', 'Hello\n\n{1 + 1}\n', /post\.mdx:3:1 Expressions/],
      ['inline expression', 'Hello {name}\n', /post\.mdx:1:7 Expressions/],
      ['spread attribute', '<TabGroup {...props}>\n</TabGroup>\n', /post\.mdx:1:1 .*props must be literals/],
      ['non-literal prop', '<TabGroup toc={x}>\n</TabGroup>\n', /post\.mdx:1:1 .*props must be literals/],
      ['inline component', 'Text <TabGroup /> more\n', /post\.mdx:1:6 Component <TabGroup> is not allowed here/],
      ['missing label', '<TabGroup>\n<Tab>\nx\n</Tab>\n</TabGroup>\n', /post\.mdx:2:1 <Tab> requires a non-empty "label"/],
      ['empty label', '<TabGroup>\n<Tab label="">\nx\n</Tab>\n</TabGroup>\n', /post\.mdx:2:1 <Tab> requires/],
      ['Tab outside TabGroup', '<Tab label="A">\nx\n</Tab>\n', /post\.mdx:1:1 <Tab> must be placed directly inside <TabGroup>/],
      ['foreign child in TabGroup', '<TabGroup>\nText\n</TabGroup>\n', /post\.mdx:2:1 <TabGroup> may only contain <Tab>/],
      ['lowercase element with expression attribute', 'Hello\n\n<div onClick={x}>text</div>\n', /post\.mdx:3:1 <div> attributes must be plain strings/],
      ['lowercase element with spread attribute', '<div {...props}>text</div>\n', /post\.mdx:1:1 <div> attributes must be plain strings/],
      ['unclosed tag', '<TabGroup>\n<Tab label="A">\nx\n', /post\.mdx:/],
      ['brace in text', 'Use { here\n', /post\.mdx:1:/],
    ];
    it.each(cases)('should throw an MdxError for %s', async (_name, source, message) => {
      const error = await run(source).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(MdxError);
      expect((error as MdxError).message).toMatch(message);
    });

    it('should add the line offset to reported lines', async () => {
      const error = await renderMdx('{x}\n', { file: 'a.mdx', lineOffset: 5 }).catch((e: unknown) => e);
      expect((error as MdxError).message).toMatch(/^a\.mdx:6:1 /);
    });
  });
});
