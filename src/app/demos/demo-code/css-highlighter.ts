import type { HighlighterCore } from 'shiki/core';

/** Same theme as the Markdown code fences (see `scripts/markdown.ts`). */
export const DEMO_CODE_THEME = 'github-dark-high-contrast';

let highlighterPromise: Promise<HighlighterCore> | undefined;

/**
 * Loads a shiki highlighter with only the CSS grammar and the fence theme, once and on demand.
 * Fine-grained imports keep the other grammars out of the bundle; the chunk loads only when a demo is rendered.
 */
export function loadCssHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= Promise.all([
    import('shiki/core'),
    import('shiki/engine/javascript'),
    import('shiki/langs/css.mjs'),
    import('shiki/themes/github-dark-high-contrast.mjs'),
  ]).then(([core, engine, css, theme]) =>
    core.createHighlighterCore({
      themes: [theme.default],
      langs: [css.default],
      engine: engine.createJavaScriptRegexEngine(),
    }),
  );
  return highlighterPromise;
}
