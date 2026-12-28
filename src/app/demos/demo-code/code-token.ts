export type CodeTokenKind = 'plain' | 'num' | 'prop' | 'fn' | 'kw' | 'cmt' | 'at' | 'sel';

/** One highlighted piece of a code snippet. Rendered as text, never as HTML. */
export interface CodeToken {
  text: string;
  kind: CodeTokenKind;
}
