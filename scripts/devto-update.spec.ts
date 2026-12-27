import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const { flattenTabs, flattenMdxTabs } = createRequire(import.meta.url)('./devto-update.js') as {
  flattenTabs: (markdown: string) => string;
  flattenMdxTabs: (markdown: string) => string;
};

describe('flattenTabs (dev.to export)', () => {
  it('should turn generic tabs into labelled sections', () => {
    const md = ':::tabs toc\n\n:::tab "Angular"\nText\n\n```ts\nlet a;\n```\n:::\n\n:::tab "React"\nOther\n:::\n\n:::\nAfter';
    const out = flattenTabs(md);
    expect(out).toContain('#### Angular\n\nText');
    expect(out).toContain('#### React\n\nOther');
    expect(out).toContain('```ts\nlet a;\n```');
    expect(out).toContain('After');
    expect(out).not.toContain(':::');
  });

  it('should turn the code shorthand into labelled sections and strip the tab meta', () => {
    const out = flattenTabs(':::tabs\n```html tab="HTML"\n<p>x</p>\n```\n\n```js tab="JS"\nlet a;\n```\n:::');
    expect(out).toBe('#### HTML\n\n```html\n<p>x</p>\n```\n\n#### JS\n\n```js\nlet a;\n```');
  });

  it('should leave ::: lines inside code fences alone', () => {
    const md = ':::tabs\n:::tab "A"\n```md\n:::\n:::tab "Fake"\n```\n:::\n:::';
    const out = flattenTabs(md);
    expect(out).toContain('```md\n:::\n:::tab "Fake"\n```');
    expect(out).not.toContain('#### Fake');
  });

  it('should keep other containers intact', () => {
    const out = flattenTabs(':::tabs\n:::tab "A"\n:::note\nx\n:::\n:::\n:::');
    expect(out).toContain(':::note\nx\n:::');
    expect(out).toContain('#### A');
  });

  it('should return unbalanced input unchanged', () => {
    const md = ':::tabs\n:::tab "A"\nbody\n:::\n';
    expect(flattenTabs(md)).toBe(md);
  });

  it('should return markdown without tabs unchanged', () => {
    const md = '# Title\n\n```js\nlet a;\n```\n';
    expect(flattenTabs(md)).toBe(md);
  });
});

describe('flattenMdxTabs (dev.to export)', () => {
  it('should turn Tab components into labelled sections and drop the wrappers and imports', () => {
    const md = "import { TabGroup, Tab } from '@x'\n\n<TabGroup toc>\n<Tab label=\"Angular\">\nText\n\n```ts\nlet a;\n```\n</Tab>\n<Tab label='React'>\nOther\n</Tab>\n</TabGroup>\nAfter";
    const out = flattenMdxTabs(md);
    expect(out).toContain('#### Angular\n\nText');
    expect(out).toContain('#### React\n\nOther');
    expect(out).toContain('```ts\nlet a;\n```');
    expect(out).toContain('After');
    expect(out).not.toMatch(/<\/?Tab|import/);
  });

  it('should leave tab-like lines inside code fences alone', () => {
    const md = '```html\n<Tab label="Fake">\n</Tab>\n```';
    expect(flattenMdxTabs(md)).toBe(md);
  });
});
