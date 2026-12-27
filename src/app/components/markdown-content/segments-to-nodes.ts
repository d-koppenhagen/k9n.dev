import type { ContentNode } from '../../models/content-node.model';
import type { ContentSegment } from './split-tab-segments';

/** Converts legacy marker segments into the node tree, so one render path serves `.md` and `.mdx`. */
export function segmentsToNodes(segments: ContentSegment[]): ContentNode[] {
  return segments.map((segment): ContentNode => {
    if (segment.type === 'html') return { type: 'html', html: segment.html };
    return {
      type: 'component',
      component: 'TabGroup',
      props: { toc: segment.toc },
      children: segment.tabs.map(
        (tab): ContentNode => ({
          type: 'component',
          component: 'Tab',
          props: { label: tab.label, id: tab.id },
          children: [{ type: 'html', html: tab.html }],
        }),
      ),
    };
  });
}
