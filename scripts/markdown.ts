/**
 * Markdown rendering pipeline for the build-time content processing.
 *
 * Configures `marked` with:
 * - `marked-shiki` for syntax highlighting (language detection from fenced code blocks)
 * - `marked-gfm-heading-id` for URL-safe heading ID generation with deduplication
 * - Custom plugin for external link attributes (rel="noopener noreferrer" target="_blank")
 *
 * Extracts h2/h3 headings for TOC data during rendering.
 * Unparseable segments render as plain text rather than failing.
 */

import { Marked, Parser, type MarkedExtension, type Token, type Tokens } from 'marked';
import { gfmHeadingId, getHeadingList, resetHeadings } from 'marked-gfm-heading-id';
import markedShiki from 'marked-shiki';
import { createHighlighter, type Highlighter } from 'shiki';

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface RenderResult {
  html: string;
  headings: Heading[];
}

const SITE_HOSTNAME = 'k9n.dev';

let highlighterInstance: Highlighter | null = null;

/**
 * Creates or returns the cached shiki highlighter instance.
 */
async function getHighlighter(): Promise<Highlighter> {
  if (!highlighterInstance) {
    highlighterInstance = await createHighlighter({
      themes: ['github-dark-high-contrast'],
      langs: ['typescript', 'javascript', 'tsx', 'jsx', 'html', 'css', 'json', 'bash', 'markdown', 'yaml', 'shell', 'xml', 'scss', 'diff'],
    });
  }
  return highlighterInstance;
}

/**
 * Custom marked extension that adds rel="noopener noreferrer" target="_blank"
 * to external links (URLs starting with http:// or https:// that don't match k9n.dev).
 */
function externalLinksExtension(): MarkedExtension {
  return {
    renderer: {
      link({ href, title, tokens }: Tokens.Link): string {
        const text = this.parser.parseInline(tokens);
        const titleAttr = title ? ` title="${title}"` : '';

        const isExternal =
          href != null &&
          (href.startsWith('http://') || href.startsWith('https://')) &&
          !isInternalUrl(href);

        if (isExternal) {
          return `<a href="${href}"${titleAttr} rel="noopener noreferrer" target="_blank">${text}</a>`;
        }

        return `<a href="${href}"${titleAttr}>${text}</a>`;
      },
    },
  };
}

/**
 * Checks if a URL belongs to the site's own hostname.
 */
function isInternalUrl(href: string): boolean {
  try {
    const url = new URL(href);
    return url.hostname === SITE_HOSTNAME || url.hostname.endsWith(`.${SITE_HOSTNAME}`);
  } catch {
    return false;
  }
}

/**
 * Custom marked extension that resolves relative image paths (./file.jpg)
 * to the correct served path (/<imageBasePath>/<slug>/file.jpg).
 */
function relativeImageExtension(slug?: string, imageBasePath = 'images/blog'): MarkedExtension {
  return {
    renderer: {
      image({ href, title, text }: Tokens.Image): string {
        let resolvedHref = href;
        if (slug && href.startsWith('./')) {
          const filename = href.slice(2);
          resolvedHref = `${imageBasePath}/${slug}/${filename}`;
        }
        const titleAttr = title ? ` title="${title}"` : '';
        return `<img src="${resolvedHref}" alt="${text}"${titleAttr}>`;
      },
    },
  };
}

/**
 * Block extension for `:::tabs ... :::` containers with generic tabs.
 *
 * ```
 * :::tabs [toc]
 * :::tab "Label"
 * Any block Markdown, several code blocks ...
 * :::
 * :::
 * ```
 *
 * Shorthand: a fenced code block with `tab="Label"` in its info string directly
 * inside `:::tabs` becomes a tab holding just that code block.
 *
 * Parsing is stack based: only openers carry a name, a bare `:::` closes the
 * innermost open container. Lines inside fenced code blocks are ignored by the
 * scanner. Tab bodies are lexed as ordinary block Markdown.
 *
 * Output is a sequence of HTML comment markers around the rendered tab bodies:
 * `<!--tabs-start-->` (or `<!--tabs-start:toc-->`), then per tab
 * `<!--tab:<label>:<id>-->` (both percent-encoded) plus the panel HTML, then
 * `<!--tabs-end-->`. The Angular `MarkdownContent` component splits the HTML at
 * these markers and renders the groups with `MarkdownTabs`. Unprocessed, the
 * comments are invisible and the content stays readable.
 *
 * Tab ids are allocated through the heading renderer of marked-gfm-heading-id, so
 * they share its slug de-duplication with real headings. For `toc` groups the
 * entry is a level 3 heading and thereby appears in the TOC.
 * Malformed containers (unclosed, empty, foreign content directly in the group,
 * nested groups) are not matched and render as ordinary Markdown.
 */
interface TabEntry {
  label: string;
  tokens: Token[];
}
interface TabsToken extends Tokens.Generic {
  type: 'tabs';
  toc: boolean;
  tabs: TabEntry[];
}
/** Percent-encodes a label for use in an HTML comment: no `-` or `!` left, so `--`, `-->` and `--!>` cannot occur. */
function encodeMarkerLabel(label: string): string {
  return encodeURIComponent(label).replace(/[-!]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
const TAB_META = /\btab=(?:"([^"]*)"|'([^']*)')/;
const TABS_OPENER = /^:::tabs(?:[ \t]+(toc))?[ \t]*$/;
const TAB_OPENER = /^:::tab(?:[ \t]+(?:"([^"]*)"|'([^']*)'))?[ \t]*$/;
const CONTAINER_CLOSE = /^:::[ \t]*$/;
const CONTAINER_OPENER = /^:::[A-Za-z]/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
interface Fence {
  char: string;
  length: number;
  info: string;
}
function openFence(line: string): Fence | undefined {
  const match = FENCE.exec(line);
  if (!match) return undefined;
  const info = match[2];
  if (match[1][0] === '`' && info.includes('`')) return undefined;
  return { char: match[1][0], length: match[1].length, info: info.trim() };
}
function closesFence(line: string, fence: Fence): boolean {
  const match = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
  return !!match && match[1][0] === fence.char && match[1].length >= fence.length;
}
/** Index of the line closing the fence opened at `start`, or -1. */
function findFenceEnd(lines: string[], start: number, fence: Fence): number {
  for (let i = start + 1; i < lines.length; i++) {
    if (closesFence(lines[i], fence)) return i;
  }
  return -1;
}
/** Index of the bare `:::` closing the container whose body starts at `start`, or -1. */
function findContainerEnd(lines: string[], start: number): number {
  let depth = 1;
  for (let i = start; i < lines.length; i++) {
    const fence = openFence(lines[i]);
    if (fence) {
      const end = findFenceEnd(lines, i, fence);
      if (end === -1) return -1;
      i = end;
    } else if (CONTAINER_CLOSE.test(lines[i])) {
      depth--;
      if (depth === 0) return i;
    } else if (CONTAINER_OPENER.test(lines[i])) {
      depth++;
    }
  }
  return -1;
}
function tabsExtension(): MarkedExtension {
  let insideTabs = false;
  return {
    extensions: [
      {
        name: 'tabs',
        level: 'block',
        start: (src: string) => src.match(/^:::tabs\b/m)?.index,
        tokenizer(this, src: string): TabsToken | undefined {
          if (insideTabs) return undefined;
          try {
            const lines = src.split('\n');
            const opener = TABS_OPENER.exec(lines[0]);
            if (!opener) return undefined;
            const entries: { label?: string; body: string; shorthand?: boolean }[] = [];
            let end = -1;
            for (let i = 1; i < lines.length && end === -1; i++) {
              const line = lines[i];
              if (line.trim() === '') continue;
              if (CONTAINER_CLOSE.test(line)) {
                end = i;
                continue;
              }
              const tab = TAB_OPENER.exec(line);
              if (tab) {
                const close = findContainerEnd(lines, i + 1);
                if (close === -1) return undefined;
                entries.push({ label: (tab[1] ?? tab[2] ?? '').trim(), body: lines.slice(i + 1, close).join('\n') });
                i = close;
                continue;
              }
              const fence = openFence(line);
              if (fence && TAB_META.test(fence.info)) {
                const close = findFenceEnd(lines, i, fence);
                if (close === -1) return undefined;
                const meta = TAB_META.exec(fence.info);
                const lang = fence.info.replace(TAB_META, '').trim().split(/\s+/)[0] ?? '';
                const fenceMark = line.trim().slice(0, fence.length);
                const body = [`${fenceMark}${lang}`, ...lines.slice(i + 1, close + 1)].join('\n');
                entries.push({ label: (meta?.[1] ?? meta?.[2] ?? '').trim() || lang, body, shorthand: true });
                i = close;
                continue;
              }
              return undefined;
            }
            if (end === -1 || entries.length === 0) return undefined;
            insideTabs = true;
            let tabs: TabEntry[];
            try {
              tabs = entries.map((entry, index) => ({
                label: entry.label || `Tab ${index + 1}`,
                tokens: this.lexer.blockTokens(entry.body, []),
              }));
            } finally {
              insideTabs = false;
            }
            const raw = lines.slice(0, end + 1).join('\n') + (end < lines.length - 1 ? '\n' : '');
            // `tokens` lets walkTokens (shiki highlighting) reach the code blocks.
            return { type: 'tabs', raw, toc: !!opener[1], tabs, tokens: tabs.flatMap((tab) => tab.tokens) };
          } catch {
            return undefined;
          }
        },
        renderer(this, token: Tokens.Generic): string {
          const { toc, tabs } = token as TabsToken;
          const items = tabs
            .map(({ label, tokens }) => {
              const id = allocateTabId(this.parser, label, toc ? 3 : 6);
              return `<!--tab:${encodeMarkerLabel(label)}:${encodeMarkerLabel(id)}-->\n${this.parser.parse(tokens)}`;
            })
            .join('');
          return `<!--tabs-start${toc ? ':toc' : ''}-->\n${items}<!--tabs-end-->\n`;
        },
      },
    ],
  };
}
/**
 * Allocates a unique id for a tab through the heading renderer, so it shares the
 * slug de-duplication of real headings. Depth 6 entries never reach the TOC
 * (`renderMarkdown` only keeps levels 2 and 3).
 */
function allocateTabId(parser: Parser, label: string, depth: number): string {
  parser.renderer.heading({
    type: 'heading',
    raw: label,
    text: label,
    depth,
    tokens: [{ type: 'text', raw: label, text: label }],
  });
  const id = getHeadingList().at(-1)?.id ?? '';
  // A label without slug characters (e.g. "!!!") yields an empty id: allocate a generic one instead.
  return id || (label === 'tab' ? 'tab' : allocateTabId(parser, 'tab', depth));
}
export interface MarkdownRenderer {
  /** Renders a Markdown slice to HTML. Falls back to escaped plain text if parsing fails. */
  render(body: string): Promise<string>;
  /** Allocates a unique slug id (shared with heading ids) for a tab label. */
  allocateId(label: string, depth: number): string;
  /** h2/h3 headings collected so far, in document order. */
  headings(): Heading[];
}

/**
 * Creates the configured Marked pipeline. Heading ids are de-duplicated across
 * all `render` calls of one renderer when `globalSlugs` is true (used for MDX,
 * where one document is rendered in several slices). The heading list is reset
 * once at creation (marked-gfm-heading-id uses global state).
 */
export async function createMarkdownRenderer(options: {
  slug?: string;
  imageBasePath?: string;
  globalSlugs?: boolean;
}): Promise<MarkdownRenderer> {
  const { slug, imageBasePath = 'images/blog', globalSlugs = false } = options;
  const highlighter = await getHighlighter();

  resetHeadings();

  const marked = new Marked();

  marked.use(
    gfmHeadingId({ globalSlugs }),
    tabsExtension(),
    markedShiki({
      highlight(code, lang) {
        // If no language specified or language not loaded, render as plain preformatted text
        if (!lang) {
          return `<pre><code>${escapeHtml(code)}</code></pre>`;
        }

        // Mermaid blocks: output as <pre class="mermaid"> for client-side rendering
        if (lang === 'mermaid') {
          return `<pre class="mermaid">${escapeHtml(code)}</pre>`;
        }

        try {
          const loadedLangs = highlighter.getLoadedLanguages();
          if (!loadedLangs.includes(lang as never)) {
            // Language not supported — render as plain preformatted text
            return `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(code)}</code></pre>`;
          }

          return highlighter.codeToHtml(code, {
            lang,
            theme: 'github-dark-high-contrast',
          });
        } catch {
          // Fallback: render as plain preformatted text on any error
          return `<pre><code>${escapeHtml(code)}</code></pre>`;
        }
      },
    }),
    externalLinksExtension(),
    relativeImageExtension(slug, imageBasePath),
  );

  return {
    async render(body: string): Promise<string> {
      try {
        return await marked.parse(body);
      } catch {
        // If parsing fails entirely, render as plain text
        return `<p>${escapeHtml(body)}</p>`;
      }
    },
    allocateId(label: string, depth: number): string {
      return allocateTabId(new Parser(marked.defaults), label, depth);
    },
    headings(): Heading[] {
      // Extract h2 and h3 headings from the heading list
      return getHeadingList()
        .filter((h) => h.level === 2 || h.level === 3)
        .map((h) => ({
          id: h.id,
          text: h.text,
          level: h.level as 2 | 3,
        }));
    },
  };
}

/**
 * Renders a markdown string to HTML with syntax highlighting, heading IDs,
 * external link attributes, and TOC heading extraction.
 *
 * @param markdownBody - The markdown content to render (without frontmatter)
 * @param slug - Optional slug for resolving relative image paths
 * @param imageBasePath - Base path for images (default: "images/blog")
 * @returns The rendered HTML and extracted h2/h3 headings for TOC
 */
export async function renderMarkdown(markdownBody: string, slug?: string, imageBasePath = 'images/blog'): Promise<RenderResult> {
  const renderer = await createMarkdownRenderer({ slug, imageBasePath, globalSlugs: false });
  const html = await renderer.render(markdownBody);
  return { html, headings: renderer.headings() };
}

/**
 * Escapes HTML special characters to prevent XSS in plain text rendering.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Disposes the cached highlighter instance.
 * Call this when the build process is complete to free resources.
 */
export async function disposeHighlighter(): Promise<void> {
  if (highlighterInstance) {
    highlighterInstance.dispose();
    highlighterInstance = null;
  }
}
