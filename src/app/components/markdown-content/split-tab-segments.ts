export interface HtmlSegment {
  type: 'html';
  html: string;
}

export interface TabsSegment {
  type: 'tabs';
  tabs: { label: string; html: string }[];
}

export type ContentSegment = HtmlSegment | TabsSegment;

// The inner part may not contain another start marker, so a stray start stays plain HTML.
const GROUP = /<!--tabs-start-->((?:(?!<!--tabs-start-->)[\s\S])*?)<!--tabs-end-->/g;
const TAB_MARKER = /<!--tab:([^>]*?)-->/g;

function decodeLabel(encoded: string): string {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

function parseTabs(inner: string): TabsSegment['tabs'] | null {
  const markers = [...inner.matchAll(TAB_MARKER)];
  if (markers.length === 0 || inner.slice(0, markers[0].index).trim() !== '') return null;
  return markers.map((marker, index) => {
    const start = marker.index + marker[0].length;
    const end = markers[index + 1]?.index ?? inner.length;
    return { label: decodeLabel(marker[1]), html: inner.slice(start, end).trim() };
  });
}

/**
 * Splits rendered Markdown HTML at the `<!--tabs-start-->`, `<!--tab:label-->` and
 * `<!--tabs-end-->` markers written by scripts/markdown.ts. Malformed or unbalanced
 * markers stay part of a plain HTML segment (browsers ignore the comments).
 */
export function splitTabSegments(html: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let plainStart = 0;
  for (const group of html.matchAll(GROUP)) {
    const tabs = parseTabs(group[1]);
    if (!tabs) continue;
    if (html.slice(plainStart, group.index).trim() !== '') segments.push({ type: 'html', html: html.slice(plainStart, group.index) });
    segments.push({ type: 'tabs', tabs });
    plainStart = group.index + group[0].length;
  }
  if (html.slice(plainStart).trim() !== '' || segments.length === 0) {
    segments.push({ type: 'html', html: html.slice(plainStart) });
  }
  return segments;
}
