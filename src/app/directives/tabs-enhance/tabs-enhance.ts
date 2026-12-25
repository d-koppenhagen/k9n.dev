import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
} from '@angular/core';

let groupCounter = 0;

/**
 * Upgrades static `[data-tabs]` groups inside the host element (rendered from
 * Markdown `:::tabs` blocks) to the WAI-ARIA APG Tabs pattern with automatic
 * activation. Without JavaScript every block stays visible below its label.
 *
 * Markup and class names match the `TabGroup` component, see tab-group-shared.css.
 */
@Directive({
  selector: '[appTabsEnhance]',
})
export class TabsEnhance {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /**
   * Trigger input: whenever the bound value changes, tab groups are
   * re-scanned. Bind it to the content that drives the host's innerHTML.
   */
  readonly appTabsEnhance = input<unknown>();

  private cleanups: (() => void)[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cleanup());

    effect(() => {
      this.appTabsEnhance(); // track changes
      this.cleanup();
      // afterNextRender only runs in the browser, so SSR output stays static.
      afterNextRender(() => this.enhanceAll(), { injector: this.injector });
    });
  }

  private cleanup(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
  }

  private enhanceAll(): void {
    const groups = this.elementRef.nativeElement.querySelectorAll<HTMLElement>(
      '[data-tabs]:not(.tab-group--enhanced)',
    );
    groups.forEach((group) => this.enhance(group));
  }

  private enhance(group: HTMLElement): void {
    const items = Array.from(group.querySelectorAll<HTMLElement>(':scope > .tab-group__item'));
    const entries = items.flatMap((item) => {
      const label = item.querySelector<HTMLElement>(':scope > .tab-group__label');
      const panel = item.querySelector<HTMLElement>(':scope > .tab-group__panel');
      return label && panel ? [{ label: label.textContent ?? '', panel }] : [];
    });
    if (entries.length === 0) return;

    const prefix = `tabs-${++groupCounter}`;
    const bar = document.createElement('div');
    bar.className = 'tab-group__bar';
    const highlight = document.createElement('div');
    highlight.className = 'tab-group__highlight';
    highlight.setAttribute('aria-hidden', 'true');
    const list = document.createElement('div');
    list.className = 'tab-group__list';
    list.setAttribute('role', 'tablist');
    list.setAttribute(
      'aria-label',
      $localize`:code tabs|Accessible name of a group of code tabs@@markdownTabs.label:Codebeispiele`,
    );
    bar.append(highlight, list);

    const tabs = entries.map(({ label, panel }, index) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tab-group__tab';
      tab.id = `${prefix}-tab-${index}`;
      tab.textContent = label;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `${prefix}-panel-${index}`);
      panel.id = `${prefix}-panel-${index}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      // APG: make the panel focusable unless it already holds a tab stop (shiki's <pre tabindex=0>).
      if (!panel.querySelector('[tabindex="0"], a[href], button, input, select, textarea')) {
        panel.tabIndex = 0;
      }
      list.append(tab);
      return tab;
    });

    const select = (index: number, focus: boolean): void => {
      tabs.forEach((tab, i) => {
        const selected = i === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        entries[i].panel.hidden = !selected;
        entries[i].panel.inert = !selected;
      });
      if (focus) tabs[index].focus();
    };

    const onClick = (event: Event): void => {
      const index = tabs.indexOf((event.target as Element).closest<HTMLButtonElement>('[role="tab"]')!);
      if (index >= 0) select(index, false);
    };
    const onKeydown = (event: KeyboardEvent): void => {
      const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
      if (current < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
      const last = tabs.length - 1;
      const next = {
        ArrowRight: current === last ? 0 : current + 1,
        ArrowLeft: current === 0 ? last : current - 1,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    };
    list.addEventListener('click', onClick);
    list.addEventListener('keydown', onKeydown);

    select(0, false);
    group.prepend(bar);
    group.classList.add('tab-group--enhanced');

    this.cleanups.push(() => {
      list.removeEventListener('click', onClick);
      list.removeEventListener('keydown', onKeydown);
    });
  }
}
