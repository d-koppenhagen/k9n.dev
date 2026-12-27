import type { ComponentNode, ContentNode } from '../../models/content-node.model';
import type { MarkdownTab } from '../markdown-tabs/markdown-tabs';

/** Maps the `Tab` component nodes of a `TabGroup` to the tabs of `MarkdownTabs`. Other nodes are ignored. */
export function tabsFromNodes(children: ContentNode[]): MarkdownTab[] {
  return children
    .filter((node): node is ComponentNode => node.type === 'component' && node.component === 'Tab')
    .map((tab, index) => ({
      label: String(tab.props['label'] ?? `Tab ${index + 1}`),
      id: String(tab.props['id'] ?? `tab-${index}`),
      html: tab.children.map((child) => (child.type === 'html' ? child.html : '')).join(''),
    }));
}
