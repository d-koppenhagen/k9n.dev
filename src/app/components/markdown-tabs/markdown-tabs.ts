import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { TabGroup, TabItem } from '../tab-group/tab-group';
import { TabFragment } from './tab-fragment';

export interface MarkdownTab {
  label: string;
  /** Unique id (build-time slug, shared with the heading ids). Set on the `role="tab"` element and used as URL fragment. */
  id: string;
  /** Rendered HTML of the panel (any block Markdown). */
  html: string;
}

/**
 * Tabs rendered from a Markdown `:::tabs` container. Thin wrapper around
 * `TabGroup` (and thereby @angular/aria) with the panel HTML bound via innerHTML.
 *
 * URL fragments: a fragment that equals a tab id, or the id of an element inside
 * an inactive panel, selects the matching tab and scrolls to the target. Groups
 * with `toc` write the id of the clicked tab to the fragment (`history.replaceState`,
 * no scrolling, no history entry); other groups never touch the URL.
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
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly tabFragment = inject(TabFragment);

  readonly tabs = input.required<MarkdownTab[]>();
  /** Write the id of the selected tab to the URL fragment on user selection. */
  readonly toc = input(false);

  protected readonly selected = signal<string | undefined>(undefined);
  protected readonly items = computed<TabItem[]>(() =>
    this.tabs().map(({ label, id, html }) => ({
      value: id,
      id,
      label,
      html: this.sanitizer.bypassSecurityTrustHtml(html),
    })),
  );
  protected readonly label = $localize`:tabs|Accessible name of a group of tabs@@markdownTabs.label:Varianten`;

  constructor() {
    effect(() => {
      const fragment = this.tabFragment.fragment();
      if (fragment) {
        untracked(() => this.revealFragment(fragment));
      }
    });
  }

  /** Called for selections made by the user (click, keyboard), not for fragment driven ones. */
  protected selectTab(id: string | undefined): void {
    this.selected.set(id);
    if (id && this.toc() && this.isBrowser) {
      const history = this.document.defaultView?.history;
      const location = this.document.defaultView?.location;
      if (history && location) {
        history.replaceState(history.state, '', `${location.pathname}${location.search}#${encodeURIComponent(id)}`);
      }
    }
  }

  private revealFragment(fragment: string): void {
    if (!this.isBrowser) return;
    const tabId = this.tabIdFor(fragment);
    if (!tabId) return;
    this.selected.set(tabId);
    // Scroll after the new panel is rendered, and once more to absorb late layout shifts.
    afterNextRender(
      () => {
        this.scrollTo(fragment);
        afterNextRender(() => this.scrollTo(fragment), { injector: this.injector });
      },
      { injector: this.injector },
    );
  }

  /** The tab to select for a fragment: the tab with that id or the tab whose panel contains the element. */
  private tabIdFor(fragment: string): string | undefined {
    const tabs = this.tabs();
    if (tabs.some((tab) => tab.id === fragment)) return fragment;
    const target = this.document.getElementById(fragment);
    if (!target || !this.host.nativeElement.contains(target)) return undefined;
    const panel = target.closest('[role="tabpanel"]');
    if (!panel) return undefined;
    const panels = Array.from(this.host.nativeElement.querySelectorAll('[role="tabpanel"]'));
    return tabs[panels.indexOf(panel)]?.id;
  }

  /** Scrolls without moving focus. The sticky header offset comes from `scroll-padding-top` (styles.css). */
  private scrollTo(fragment: string): void {
    this.document.getElementById(fragment)?.scrollIntoView({ block: 'start' });
  }
}
