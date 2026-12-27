import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ContentNode } from '../../models/content-node.model';
import { MarkdownTabs } from '../markdown-tabs/markdown-tabs';
import { tabsFromNodes } from './tabs-from-nodes';

/** `<TabGroup>` of MDX content: adapter from the node tree to `MarkdownTabs`. */
@Component({
  selector: 'app-content-tab-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MarkdownTabs],
  templateUrl: './content-tab-group.html',
})
export class ContentTabGroup {
  readonly toc = input(false);
  readonly children = input.required<ContentNode[]>();
  protected readonly tabs = computed(() => tabsFromNodes(this.children()));
}
