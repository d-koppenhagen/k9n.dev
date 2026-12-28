import type { CodeToken, CodeTokenKind } from './code-token';

// Capture groups map to GROUP_KINDS in order.
const TOKEN =
  /(<[^>\n]+>)|(@[a-z-]+)|(#[0-9a-f]{3,8}\b|\b\d+(?:\.\d+)?%?)|(--[\w-]+|[a-z-]+)(?=\s*:)|([a-z-]+)(?=\()|(\.[a-z][\w-]*|:root)|\b(oklab|black|white|light dark|var)\b/gi;

const GROUP_KINDS: readonly CodeTokenKind[] = ['cmt', 'at', 'num', 'prop', 'fn', 'sel', 'kw'];

/** Minimal CSS highlighter that returns tokens instead of HTML, so the template only ever renders text. */
export function highlightCss(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) tokens.push({ text: code.slice(last, start), kind: 'plain' });
    const groupIndex = match.findIndex((value, index) => index > 0 && value !== undefined);
    tokens.push({ text: match[0], kind: GROUP_KINDS[groupIndex - 1] });
    last = start + match[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), kind: 'plain' });
  return tokens;
}
