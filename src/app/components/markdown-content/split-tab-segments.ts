export interface HtmlSegment {
  type: 'html';
  html: string;
}

export interface TabsSegment {
  type: 'tabs';
  /** Set by `<!--tabs-start:toc-->`: the tab id is written to the URL fragment on selection. */
  toc: boolean;
  tabs: { label: string; id: string; html: string }[];
}

export type ContentSegment = HtmlSegment | TabsSegment;

// The inner part may not contain another start marker, so a stray start stays plain HTML.
const GROUP = /<!--tabs-start(:toc)?-->((?:(?!<!--tabs-start(?::toc)?-->)[\s\S])*?)<!--tabs-end-->/g;
// `<!--tab:<label>:<id>-->`, both parts percent-encoded (so they never contain `:`). The id is optional.
const TAB_MARKER = /<!--tab:([^:>]*?)(?::([^>]*?))?-->/g;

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
    const id = decodeLabel(marker[2] ?? '').trim();
    return { label: decodeLabel(marker[1]), id: id || `tab-${index}`, html: inner.slice(start, end).trim() };
  });
}

/**
 * Splits rendered Markdown HTML at the `<!--tabs-start-->` (or `:toc`), `<!--tab:label:id-->` and
 * `<!--tabs-end-->` markers written by scripts/markdown.ts. Malformed or unbalanced
 * markers stay part of a plain HTML segment (browsers ignore the comments).
 */
export function splitTabSegments(html: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let plainStart = 0;
  for (const group of html.matchAll(GROUP)) {
    const tabs = parseTabs(group[2]);
    if (!tabs) continue;
    if (html.slice(plainStart, group.index).trim() !== '') segments.push({ type: 'html', html: html.slice(plainStart, group.index) });
    segments.push({ type: 'tabs', toc: group[1] !== undefined, tabs });
    plainStart = group.index + group[0].length;
  }
  if (html.slice(plainStart).trim() !== '' || segments.length === 0) {
    segments.push({ type: 'html', html: html.slice(plainStart) });
  }
  return segments;
}
