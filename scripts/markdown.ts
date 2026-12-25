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

import { Marked, type MarkedExtension, type Tokens } from 'marked';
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
 * Block extension for `:::tabs ... :::` containers. Each fenced code block inside
 * becomes one tab; the `tab="Label"` meta of the info string is the label and
 * falls back to the language name.
 *
 * Output is a sequence of HTML comment markers around the highlighted blocks:
 * `<!--tabs-start-->`, then per tab `<!--tab:<encodeURIComponent(label)>-->` plus
 * the panel HTML, then `<!--tabs-end-->`. The Angular `MarkdownContent` component
 * splits the HTML at these markers and renders the groups with `MarkdownTabs`.
 * Unprocessed, the comments are invisible and the code blocks stay readable.
 * Containers that are unclosed or hold anything but code blocks are not matched
 * and render as ordinary Markdown.
 */
interface TabsToken extends Tokens.Generic {
  type: 'tabs';
  tabs: { label: string; code: Tokens.Code }[];
}
/** Percent-encodes a label for use in an HTML comment: no `-` or `!` left, so `--`, `-->` and `--!>` cannot occur. */
function encodeMarkerLabel(label: string): string {
  return encodeURIComponent(label).replace(/[-!]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
const TAB_META = /\btab=(?:"([^"]*)"|'([^']*)')/;
function tabsExtension(): MarkedExtension {
  return {
    extensions: [
      {
        name: 'tabs',
        level: 'block',
        start: (src: string) => src.match(/^:::tabs[ \t]*$/m)?.index,
        tokenizer(this, src: string): TabsToken | undefined {
          const match = /^:::tabs[ \t]*\n([\s\S]*?)\n:::[ \t]*(?:\n|$)/.exec(src);
          if (!match) return undefined;
          const inner = this.lexer.blockTokens(match[1], []);
          const tabs: TabsToken['tabs'] = [];
          for (const token of inner) {
            if (token.type === 'space') continue;
            if (token.type !== 'code') return undefined;
            const code = token as Tokens.Code;
            const info = code.lang ?? '';
            const meta = TAB_META.exec(info);
            const lang = info.replace(TAB_META, '').trim().split(/\s+/)[0] || undefined;
            code.lang = lang;
            tabs.push({ label: (meta?.[1] ?? meta?.[2] ?? lang ?? 'Code').trim() || 'Code', code });
          }
          if (tabs.length === 0) return undefined;
          // `tokens` lets walkTokens (shiki highlighting) reach the code blocks.
          return { type: 'tabs', raw: match[0], tabs, tokens: tabs.map((tab) => tab.code) };
        },
        renderer(this, token: Tokens.Generic): string {
          const items = (token as TabsToken).tabs
            .map(({ label, code }) => `<!--tab:${encodeMarkerLabel(label)}-->\n${this.parser.parse([code])}`)
            .join('');
          return `<!--tabs-start-->\n${items}<!--tabs-end-->\n`;
        },
      },
    ],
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
  const highlighter = await getHighlighter();

  // Reset heading list for each render call (marked-gfm-heading-id uses global state)
  resetHeadings();

  const marked = new Marked();

  marked.use(
    gfmHeadingId(),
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

  let html: string;
  try {
    html = await marked.parse(markdownBody);
  } catch {
    // If parsing fails entirely, render as plain text
    html = `<p>${escapeHtml(markdownBody)}</p>`;
  }

  // Extract h2 and h3 headings from the heading list
  const allHeadings = getHeadingList();
  const headings: Heading[] = allHeadings
    .filter((h) => h.level === 2 || h.level === 3)
    .map((h) => ({
      id: h.id,
      text: h.text,
      level: h.level as 2 | 3,
    }));

  return { html, headings };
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
