import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TabGroup, TabItem } from '../tab-group/tab-group';

export interface MarkdownTab {
  label: string;
  /** Rendered HTML of the panel (shiki-highlighted code block). */
  html: string;
}

/**
 * Code tabs rendered from a Markdown `:::tabs` container. Thin wrapper around
 * `TabGroup` (and thereby @angular/aria) with the panel HTML bound via innerHTML.
 */
@Component({
  selector: 'app-markdown-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TabGroup],
  templateUrl: './markdown-tabs.html',
  host: { class: 'markdown-tabs' },
})
export class MarkdownTabs {
  private readonly sanitizer = inject(DomSanitizer);

  readonly tabs = input.required<MarkdownTab[]>();

  protected readonly items = computed<TabItem[]>(() =>
    this.tabs().map(({ label, html }, index) => ({
      value: `tab-${index}`,
      label,
      html: this.sanitizer.bypassSecurityTrustHtml(html),
    })),
  );

  protected readonly label = $localize`:code tabs|Accessible name of a group of code tabs@@markdownTabs.label:Codebeispiele`;
}
