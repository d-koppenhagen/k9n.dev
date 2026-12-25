import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  input,
  model,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { SafeHtml } from '@angular/platform-browser';
import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';
import { TabPanelContent } from './tab-panel-content';

export interface TabItem {
  /** Unique value linking a tab to its panel. */
  value: string;
  /** Optional id of the `role="tab"` element (e.g. a URL fragment target). Must be unique on the page. */
  id?: string;
  /** Visible tab label. */
  label: string;
  disabled?: boolean;
  /** Trusted HTML for the panel. Takes precedence over an `appTabPanel` template. */
  html?: SafeHtml;
}

/**
 * Tabs following the WAI-ARIA Authoring Practices "Tabs" pattern
 * (tablist/tab/tabpanel, roving tabindex, arrow/Home/End keys).
 *
 * The active tab is highlighted by a single element that is positioned with
 * CSS anchor positioning. Its bottom corners flare outwards (`corner-shape: scoop`).
 */
@Component({
  selector: 'app-tab-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, TabList, Tab, TabPanel, TabContent, NgTemplateOutlet],
  templateUrl: './tab-group.html',
  styleUrl: './tab-group.css',
})
export class TabGroup {
  private static nextGroupId = 0;
  private readonly groupId = `app-tab-group-${TabGroup.nextGroupId++}`;

  /** Tabs to render. */
  readonly tabs = input.required<TabItem[]>();

  /** Accessible name of the tab list. */
  readonly label = input.required<string>();

  /**
   * `follow`: arrow keys select the focused tab (automatic activation).
   * `explicit`: Enter or Space selects it (manual activation).
   */
  readonly selectionMode = input<'follow' | 'explicit'>('follow');

  /** Value of the selected tab. Defaults to the first enabled tab. */
  readonly selected = model<string>();

  protected readonly panels = contentChildren(TabPanelContent);

  protected readonly activeValue = computed(
    () => this.selected() ?? this.tabs().find((tab) => !tab.disabled)?.value,
  );

  protected tabId(tab: TabItem): string {
    return tab.id ?? `${this.groupId}-tab-${tab.value}`;
  }

  protected panelTemplate(value: string) {
    return this.panels().find((panel) => panel.value() === value)?.template ?? null;
  }
}
