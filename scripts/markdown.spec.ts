import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, afterAll } from 'vitest';
import { renderMarkdown, disposeHighlighter } from './markdown';

afterAll(async () => {
  await disposeHighlighter();
});

describe('renderMarkdown', () => {
  describe('external link attributes', () => {
    it('should add rel="noopener noreferrer" and target="_blank" to external links', async () => {
      const md = '[Example](https://example.com)';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('rel="noopener noreferrer"');
      expect(result.html).toContain('target="_blank"');
      expect(result.html).toContain('href="https://example.com"');
    });

    it('should add external attributes to http:// links', async () => {
      const md = '[HTTP](http://example.org/page)';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('rel="noopener noreferrer"');
      expect(result.html).toContain('target="_blank"');
    });

    it('should NOT add external attributes to internal k9n.dev links', async () => {
      const md = '[Blog](https://k9n.dev/blog)';
      const result = await renderMarkdown(md);
      expect(result.html).not.toContain('rel="noopener noreferrer"');
      expect(result.html).not.toContain('target="_blank"');
      expect(result.html).toContain('href="https://k9n.dev/blog"');
    });

    it('should NOT add external attributes to k9n.dev subdomain links', async () => {
      const md = '[Sub](https://www.k9n.dev/page)';
      const result = await renderMarkdown(md);
      expect(result.html).not.toContain('rel="noopener noreferrer"');
      expect(result.html).not.toContain('target="_blank"');
    });

    it('should NOT add external attributes to relative links', async () => {
      const md = '[About](/about)';
      const result = await renderMarkdown(md);
      expect(result.html).not.toContain('rel="noopener noreferrer"');
      expect(result.html).not.toContain('target="_blank"');
    });

    it('should NOT add external attributes to anchor-only links', async () => {
      const md = '[Section](#section-1)';
      const result = await renderMarkdown(md);
      expect(result.html).not.toContain('rel="noopener noreferrer"');
      expect(result.html).not.toContain('target="_blank"');
    });
  });

  describe('heading ID generation', () => {
    it('should generate lowercase, hyphen-separated IDs from heading text', async () => {
      const md = '## Hello World\n\n### My Great Section';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('id="hello-world"');
      expect(result.html).toContain('id="my-great-section"');
    });

    it('should strip special characters from heading IDs', async () => {
      const md = '## Special Characters: Test! @#$%';
      const result = await renderMarkdown(md);
      // ID should be URL-safe: lowercase, hyphen-separated, no special chars
      const idMatch = result.html.match(/id="([^"]+)"/);
      expect(idMatch).not.toBeNull();
      const id = idMatch![1];
      expect(id).toBe(id.toLowerCase());
      expect(id).not.toMatch(/[^a-z0-9-]/);
    });

    it('should generate URL-safe IDs (no spaces, no uppercase)', async () => {
      const md = '## UPPERCASE Heading With MIXED Case';
      const result = await renderMarkdown(md);
      const idMatch = result.html.match(/id="([^"]+)"/);
      expect(idMatch).not.toBeNull();
      const id = idMatch![1];
      expect(id).toBe(id.toLowerCase());
      expect(id).not.toContain(' ');
      expect(id).toMatch(/^[a-z0-9-]+$/);
    });

    it('should deduplicate heading IDs with numeric suffixes', async () => {
      const md = '## Intro\n\n## Intro\n\n## Intro';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('id="intro"');
      expect(result.html).toContain('id="intro-1"');
      expect(result.html).toContain('id="intro-2"');
    });

    it('should deduplicate heading IDs across different heading levels', async () => {
      const md = '## Setup\n\n### Setup';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('id="setup"');
      expect(result.html).toContain('id="setup-1"');
    });
  });

  describe('code block syntax highlighting', () => {
    it('should syntax-highlight code blocks with a supported language', async () => {
      const md = '```typescript\nconst x = 1;\n```';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('shiki');
      expect(result.html).toContain('github-dark-high-contrast');
    });

    it('should include the code content in highlighted output', async () => {
      const md = '```javascript\nfunction hello() { return 42; }\n```';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('hello');
      expect(result.html).toContain('42');
    });

    it('should render code blocks without language as plain preformatted text', async () => {
      const md = '```\nplain text here\n```';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('<pre><code>plain text here</code></pre>');
      expect(result.html).not.toContain('shiki');
    });

    it('should render unsupported languages as plain preformatted text', async () => {
      const md = '```unknownlang123\nsome code\n```';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('<pre><code');
      expect(result.html).toContain('some code');
      expect(result.html).not.toContain('shiki');
    });

    it('should escape HTML in plain preformatted code blocks', async () => {
      const md = '```\n<div class="test">&amp;</div>\n```';
      const result = await renderMarkdown(md);
      expect(result.html).toContain('&lt;div');
      expect(result.html).toContain('&amp;amp;');
    });
  });

  describe('general rendering', () => {
    it('should render basic markdown to HTML', async () => {
      const result = await renderMarkdown('## Hello\n\nA paragraph.');
      expect(result.html).toContain('<h2 id="hello">Hello</h2>');
      expect(result.html).toContain('<p>A paragraph.</p>');
    });

    it('should extract h2 and h3 headings for TOC', async () => {
      const md = '# Title\n\n## Section 1\n\n### Subsection\n\n## Section 2\n\n#### Deep';
      const result = await renderMarkdown(md);
      expect(result.headings).toHaveLength(3);
      expect(result.headings[0]).toEqual({ id: 'section-1', text: 'Section 1', level: 2 });
      expect(result.headings[1]).toEqual({ id: 'subsection', text: 'Subsection', level: 3 });
      expect(result.headings[2]).toEqual({ id: 'section-2', text: 'Section 2', level: 2 });
    });

    it('should not include h1 or h4+ headings in TOC', async () => {
      const md = '# H1\n\n#### H4\n\n##### H5';
      const result = await renderMarkdown(md);
      expect(result.headings).toHaveLength(0);
    });

    it('should handle empty markdown input', async () => {
      const result = await renderMarkdown('');
      expect(result.html).toBeDefined();
      expect(result.headings).toEqual([]);
    });

    it('should render unparseable segments as plain text rather than failing', async () => {
      const md = 'Some text with <unclosed tag and [broken link(';
      const result = await renderMarkdown(md);
      expect(result.html).toBeDefined();
      expect(result.html.length).toBeGreaterThan(0);
    });
  });
  describe('tabs (:::tabs)', () => {
    const tabs = (inner: string, flag = '') => `:::tabs${flag}\n${inner}\n:::\n`;
    const tab = (label: string, body: string) => `:::tab "${label}"\n${body}\n:::\n`;
    const markers = (html: string) =>
      [...html.matchAll(/<!--tab:([^:>]*):([^>]*?)-->/g)].map((match) => ({
        label: decodeURIComponent(match[1]),
        id: decodeURIComponent(match[2]),
      }));
    const labels = (html: string) => markers(html).map((marker) => marker.label);

    describe('shorthand with fenced code blocks', () => {
      it('should wrap the blocks in markers with one tab marker per code block', async () => {
        const md = tabs('```html tab="HTML"\n<p>x</p>\n```\n\n```js tab="JavaScript"\nconst a = 1;\n```');
        const { html } = await renderMarkdown(md);
        expect(html.match(/<!--tabs-start-->/g)).toHaveLength(1);
        expect(html.match(/<!--tabs-end-->/g)).toHaveLength(1);
        expect(markers(html)).toEqual([
          { label: 'HTML', id: 'html' },
          { label: 'JavaScript', id: 'javascript' },
        ]);
        expect(html.indexOf('<!--tabs-start-->')).toBeLessThan(html.indexOf('<!--tab:HTML:html-->'));
        expect(html.indexOf('<!--tab:JavaScript:javascript-->')).toBeLessThan(html.indexOf('<!--tabs-end-->'));
        expect(html.match(/<pre class="shiki/g)).toHaveLength(2);
        expect(html).not.toContain(':::');
        expect(html).not.toContain('tab="');
      });

      it('should fall back to the language name when the label is missing in the meta', async () => {
        const { html } = await renderMarkdown(tabs('```html tab=""\n<p>x</p>\n```\n\n```js tab=\'\'\nlet a;\n```'));
        expect(labels(html)).toEqual(['html', 'js']);
      });

      it('should mix shorthand and generic tabs', async () => {
        const { html } = await renderMarkdown(tabs(`\`\`\`js tab="Code"\nlet a;\n\`\`\`\n\n${tab('Prose', 'Hello **world**')}`));
        expect(labels(html)).toEqual(['Code', 'Prose']);
        expect(html).toContain('<strong>world</strong>');
      });

      it('should ignore a fence without tab meta directly in the group (plain content)', async () => {
        const { html } = await renderMarkdown(tabs('```js\nlet a;\n```'));
        expect(html).not.toContain('<!--tabs-start');
      });
    });

    describe('generic tabs', () => {
      it('should render prose, lists, links and several code blocks in a tab', async () => {
        const body = [
          'Intro with [a link](https://example.com/x).',
          '',
          '- one',
          '- two',
          '',
          '```bash',
          'npm i x',
          '```',
          '',
          '```ts',
          'const a: number = 1;',
          '```',
        ].join('\n');
        const { html } = await renderMarkdown(tabs(`${tab('Angular', body)}\n${tab('React', 'Other')}`));
        expect(labels(html)).toEqual(['Angular', 'React']);
        expect(html).toContain('<li>one</li>');
        expect(html).toContain('href="https://example.com/x" rel="noopener noreferrer"');
        expect(html.match(/<pre class="shiki/g)).toHaveLength(2);
        expect(html).not.toContain(':::');
      });

      it('should render images inside tabs', async () => {
        const { html } = await renderMarkdown(tabs(tab('A', '![alt](./pic.png)')), 'my-post');
        expect(html).toContain('<img src="images/blog/my-post/pic.png" alt="alt">');
      });

      it('should highlight code with shiki inside tabs', async () => {
        const { html } = await renderMarkdown(tabs(tab('JS', '```js\nconst a = 1;\n```')));
        expect(html).toContain('<pre class="shiki');
        expect(html).toContain('style="color:');
      });

      it('should not treat ::: lines inside code fences as containers', async () => {
        const body = ['```md', ':::', ':::tab "Fake"', '```', '', '~~~~', ':::', '~~~~', '', 'tail'].join('\n');
        const { html } = await renderMarkdown(tabs(`${tab('Real', body)}\n${tab('Two', 'x')}`));
        expect(labels(html)).toEqual(['Real', 'Two']);
        expect(html).toContain('tail');
      });

      it('should respect fences longer than three characters', async () => {
        const body = '````md\n```\n:::\n```\n````\n\nafter';
        const { html } = await renderMarkdown(tabs(tab('Real', body)));
        expect(labels(html)).toEqual(['Real']);
        expect(html).toContain('after');
      });

      it('should close the innermost container with a bare :::', async () => {
        const { html } = await renderMarkdown(`${tabs(tab('A', 'in a'))}\nAfter group.`);
        expect(html).toContain('<p>After group.</p>');
        expect(html.indexOf('<!--tabs-end-->')).toBeLessThan(html.indexOf('After group.'));
        expect(html.indexOf('in a')).toBeLessThan(html.indexOf('<!--tabs-end-->'));
      });

      it('should keep other ::: containers inside a tab from closing the tab', async () => {
        const { html } = await renderMarkdown(tabs(tab('A', ':::note\ninner\n:::\n\nstill a')));
        expect(labels(html)).toEqual(['A']);
        expect(html).toContain('still a');
      });

      it('should number tabs without a label', async () => {
        const md = tabs(':::tab\nfirst\n:::\n:::tab ""\nsecond\n:::');
        const { html } = await renderMarkdown(md);
        expect(labels(html)).toEqual(['Tab 1', 'Tab 2']);
        expect(markers(html).map((m) => m.id)).toEqual(['tab-1', 'tab-2']);
      });

      it('should accept single-quoted labels', async () => {
        const { html } = await renderMarkdown(tabs(":::tab 'Vue 3'\nx\n:::"));
        expect(markers(html)).toEqual([{ label: 'Vue 3', id: 'vue-3' }]);
      });

      it('should encode labels so comments stay well-formed', async () => {
        const label = '<img src=x onerror=alert(1)> -- a --> b --!> c: d';
        const { html } = await renderMarkdown(tabs(tab(label, 'x')));
        const marker = /<!--tab:([^]*?)-->/.exec(html)![1];
        expect(marker).not.toMatch(/[<>"'\s!-]/);
        expect(marker.split(':')).toHaveLength(2);
        expect(decodeURIComponent(marker.split(':')[0])).toBe(label);
        expect(html).not.toContain('<img src=x');
      });
    });

    describe('malformed input', () => {
      const plain = async (md: string) => {
        const { html } = await renderMarkdown(md);
        expect(html).not.toContain('<!--tabs-start');
        return html;
      };

      it('should render an unclosed group as plain content', async () => {
        const html = await plain(':::tabs\n:::tab "A"\nbody\n:::\n');
        expect(html).toContain('body');
      });

      it('should render an unclosed tab as plain content', async () => {
        await plain(':::tabs\n:::tab "A"\nbody\n');
      });

      it('should render an unclosed fence inside a tab as plain content', async () => {
        await plain(':::tabs\n:::tab "A"\n```js\nlet a;\n:::\n:::\n');
      });

      it('should render an orphan tab as plain content', async () => {
        const html = await plain(':::tab "A"\nbody\n:::\n');
        expect(html).toContain('body');
      });

      it('should render an empty group as plain content', async () => {
        await plain(':::tabs\n:::\n');
        await plain(':::tabs\n\n\n:::\n');
      });

      it('should render stray prose directly inside the group as plain content', async () => {
        const html = await plain(tabs(`stray\n${tab('A', 'x')}`));
        expect(html).toContain('stray');
      });

      it('should render unknown flags as plain content', async () => {
        await plain(tabs(tab('A', 'x'), ' foo'));
      });

      it('should leave a nested group inside a tab as plain text', async () => {
        const { html } = await renderMarkdown(tabs(tab('Outer', ':::tabs\n:::tab "Inner"\nx\n:::\n:::')));
        expect(html.match(/<!--tabs-start/g)).toHaveLength(1);
        expect(labels(html)).toEqual(['Outer']);
      });
    });

    describe('tab ids and the toc flag', () => {
      it('should slugify labels into ids', async () => {
        const { html } = await renderMarkdown(tabs(`${tab('Angular', 'a')}${tab('Vue 3', 'b')}`));
        expect(markers(html)).toEqual([
          { label: 'Angular', id: 'angular' },
          { label: 'Vue 3', id: 'vue-3' },
        ]);
      });

      it('should de-duplicate ids of equal labels', async () => {
        const { html } = await renderMarkdown(tabs(`${tab('A', 'a')}${tab('A', 'b')}`));
        expect(markers(html).map((m) => m.id)).toEqual(['a', 'a-1']);
      });

      it('should de-duplicate ids against headings (before and after)', async () => {
        const md = `## Angular\n\n${tabs(tab('Angular', 'x'))}\n## Angular\n`;
        const { html, headings } = await renderMarkdown(md);
        expect(markers(html)[0].id).toBe('angular-1');
        expect(html).toContain('<h2 id="angular">');
        expect(html).toContain('<h2 id="angular-2">');
        expect(headings.map((h) => h.id)).toEqual(['angular', 'angular-2']);
      });

      it('should use ids unique across several groups', async () => {
        const { html } = await renderMarkdown(`${tabs(tab('X', 'a'))}\n${tabs(tab('X', 'b'))}`);
        const ids = markers(html).map((m) => m.id);
        expect(new Set(ids).size).toBe(2);
      });

      it('should fall back to a generic id for labels without slug characters', async () => {
        const { html } = await renderMarkdown(tabs(tab('!!!', 'a')));
        expect(markers(html)[0].id).toBeTruthy();
      });

      it('should add one level 3 TOC entry per tab for the toc flag', async () => {
        const md = `## Intro\n\n${tabs(`${tab('Angular', 'a')}${tab('Vue 3', 'b')}`, ' toc')}\n## Next\n`;
        const { html, headings } = await renderMarkdown(md);
        expect(html).toContain('<!--tabs-start:toc-->');
        expect(headings).toEqual([
          { id: 'intro', text: 'Intro', level: 2 },
          { id: 'angular', text: 'Angular', level: 3 },
          { id: 'vue-3', text: 'Vue 3', level: 3 },
          { id: 'next', text: 'Next', level: 2 },
        ]);
        expect(markers(html).map((m) => m.id)).toEqual(['angular', 'vue-3']);
      });

      it('should not add TOC entries without the toc flag', async () => {
        const { html, headings } = await renderMarkdown(`## Intro\n\n${tabs(tab('Angular', 'a'))}`);
        expect(html).toContain('<!--tabs-start-->');
        expect(headings.map((h) => h.id)).toEqual(['intro']);
      });

      it('should keep headings inside a tab in the TOC', async () => {
        const { headings } = await renderMarkdown(tabs(tab('A', '### Deep')));
        expect(headings).toEqual([{ id: 'deep', text: 'Deep', level: 3 }]);
      });
    });

    it('should render the blocks after the container normally', async () => {
      const { html } = await renderMarkdown(`${tabs(tab('A', 'x'))}\nAfter.`);
      expect(html).toContain('<!--tabs-end-->');
      expect(html).toContain('<p>After.</p>');
    });

    it('should render the aria-live post with one toc group and no dangling anchor', async () => {
      const raw = readFileSync(join(__dirname, '../src/content/blog/2025-11-aria-live/README.md'), 'utf-8');
      const body = raw.replace(/^---\n[\s\S]*?\n---\n/, '');
      const { html, headings } = await renderMarkdown(body, '2025-11-aria-live');
      expect(html.match(/<!--tabs-start:toc-->/g)).toHaveLength(1);
      expect(markers(html).map((m) => m.id)).toEqual(['angular', 'vue-3', 'react']);
      expect(html).not.toContain('#announcing-from-a-component');
      expect(headings.filter((h) => h.level === 3).map((h) => h.id)).toEqual(
        expect.arrayContaining(['angular', 'vue-3', 'react']),
      );
      const danglingLinks = [...html.matchAll(/href="#([^"]+)"/g)]
        .map((m) => m[1])
        .filter((id) => !html.includes(`id="${id}"`) && !markers(html).some((m) => m.id === id));
      expect(danglingLinks).toEqual([]);
    });
  });
});
