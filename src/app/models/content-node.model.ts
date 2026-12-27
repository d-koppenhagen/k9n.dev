/** Pre-rendered HTML piece of a document. */
export interface HtmlNode {
  type: 'html';
  html: string;
}

/** Whitelisted Angular component used in MDX content. */
export interface ComponentNode {
  type: 'component';
  component: string;
  props: Record<string, string | number | boolean>;
  children: ContentNode[];
}

export type ContentNode = HtmlNode | ComponentNode;
