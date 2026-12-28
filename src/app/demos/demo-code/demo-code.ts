import { ChangeDetectionStrategy, Component, afterNextRender, computed, input, signal } from '@angular/core';
import type { HighlighterCore, ThemedToken } from 'shiki/core';
import { DEMO_CODE_THEME, loadCssHighlighter } from './css-highlighter';

const FONT_STYLE_ITALIC = 1;
const FONT_STYLE_BOLD = 2;
const FONT_STYLE_UNDERLINE = 4;

interface CodeLine {
  tokens: readonly ThemedToken[];
}

/**
 * CSS code block of the demos. It looks like the Markdown code fences: same shiki theme and the same block styles.
 * The tokens are rendered as text with style bindings, never as innerHTML. Until the highlighter has loaded
 * (and on the server) the code is shown unhighlighted.
 */
@Component({
  selector: 'app-demo-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-code.html',
  styleUrl: './demo-code.css',
  host: { lang: 'en' },
})
export class DemoCode {
  /** CSS source to show. */
  readonly code = input.required<string>();

  private readonly highlighter = signal<HighlighterCore | undefined>(undefined);

  /** Highlighted lines, or the plain lines until the highlighter is available. */
  protected readonly view = computed(() => {
    const highlighter = this.highlighter();
    if (!highlighter) {
      const lines = this.code().split('\n').map((content): CodeLine => ({ tokens: [{ content, offset: 0 }] }));
      return { lines, fg: null, bg: null };
    }
    const { tokens, fg, bg } = highlighter.codeToTokens(this.code(), { lang: 'css', theme: DEMO_CODE_THEME });
    return { lines: tokens.map((line): CodeLine => ({ tokens: line })), fg: fg ?? null, bg: bg ?? null };
  });

  constructor() {
    afterNextRender(() => {
      void loadCssHighlighter().then((highlighter) => this.highlighter.set(highlighter));
    });
  }

  protected fontStyle(token: ThemedToken): string | null {
    return (token.fontStyle ?? 0) & FONT_STYLE_ITALIC ? 'italic' : null;
  }

  protected fontWeight(token: ThemedToken): string | null {
    return (token.fontStyle ?? 0) & FONT_STYLE_BOLD ? 'bold' : null;
  }

  protected textDecoration(token: ThemedToken): string | null {
    return (token.fontStyle ?? 0) & FONT_STYLE_UNDERLINE ? 'underline' : null;
  }
}
