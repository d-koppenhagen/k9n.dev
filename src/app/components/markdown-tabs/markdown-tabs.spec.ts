import { PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MarkdownTab, MarkdownTabs } from './markdown-tabs';
import { TabFragment } from './tab-fragment';

describe('MarkdownTabs', () => {
  const tabs: MarkdownTab[] = [
    { label: 'HTML', id: 'html', html: '<pre class="shiki" style="color:#fff"><code>html code</code></pre>' },
    { label: 'JavaScript', id: 'javascript', html: '<pre class="shiki"><code>js code</code></pre>' },
    { label: 'CSS', id: 'css', html: '<pre class="shiki"><code>css code</code></pre>' },
  ];

  const fragment = signal<string | null>(null);
  let scrollIntoView: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fragment.set(null);
    scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView;
    TestBed.configureTestingModule({
      providers: [{ provide: TabFragment, useValue: { fragment: fragment.asReadonly() } }],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  function setup(input: MarkdownTab[] = tabs, options: { toc?: boolean } = {}) {
    const fixture = TestBed.createComponent(MarkdownTabs);
    document.body.appendChild(fixture.nativeElement);
    fixture.componentRef.setInput('tabs', input);
    fixture.componentRef.setInput('toc', options.toc ?? false);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const tabEls = () => Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
    const press = (target: HTMLElement, key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return { fixture, el, tabEls, press };
  }

  it('renders the ARIA tabs structure with a named tablist', () => {
    const { el, tabEls } = setup();
    expect(el.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBeTruthy();
    expect(tabEls().map((tab) => tab.textContent?.trim())).toEqual(['HTML', 'JavaScript', 'CSS']);
    expect(el.querySelectorAll('[role="tabpanel"]')).toHaveLength(3);
    tabEls().forEach((tab) => {
      const panel = el.querySelector(`#${tab.getAttribute('aria-controls')}`);
      expect(panel?.getAttribute('aria-labelledby')).toBe(tab.id);
    });
  });

  it('keeps every panel in the DOM and marks inactive ones inert', () => {
    const { el } = setup();
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    expect(panels.map((panel) => panel.textContent)).toEqual(['html code', 'js code', 'css code']);
    expect(panels.map((panel) => panel.hasAttribute('inert'))).toEqual([false, true, true]);
  });

  it('keeps inline styles of the highlighted markup', () => {
    const { el } = setup();
    expect(el.querySelector('pre')?.getAttribute('style')).toContain('color');
  });

  it('moves the selection with arrow keys, Home and End', () => {
    const { fixture, tabEls, press } = setup();
    tabEls()[0].focus();
    press(tabEls()[0], 'ArrowRight');
    fixture.detectChanges();
    expect(tabEls().map((tab) => tab.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    press(tabEls()[1], 'End');
    fixture.detectChanges();
    expect(tabEls()[2].getAttribute('aria-selected')).toBe('true');
    press(tabEls()[2], 'Home');
    fixture.detectChanges();
    expect(tabEls()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('shows the matching panel when a tab is clicked', () => {
    const { fixture, el, tabEls } = setup();
    tabEls()[2].click();
    fixture.detectChanges();
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    expect(panels.map((panel) => panel.hasAttribute('inert'))).toEqual([true, true, false]);
  });

  it('updates when the tabs change', () => {
    const { fixture, el, tabEls } = setup();
    fixture.componentRef.setInput('tabs', [{ label: 'Only', id: 'only', html: '<pre>one</pre>' }]);
    fixture.detectChanges();
    expect(tabEls().map((tab) => tab.textContent?.trim())).toEqual(['Only']);
    expect(el.querySelector('[role="tabpanel"]')?.textContent).toBe('one');
  });

  it('sets the tab ids on the role="tab" elements', () => {
    const { tabEls } = setup();
    expect(tabEls().map((tab) => tab.id)).toEqual(['html', 'javascript', 'css']);
  });

  describe('URL fragment', () => {
    const selected = (tabEls: () => HTMLElement[]) => tabEls().map((tab) => tab.getAttribute('aria-selected'));

    it('selects the tab whose id equals the fragment and scrolls to it', async () => {
      const { fixture, tabEls } = setup();
      fragment.set('css');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(selected(tabEls)).toEqual(['false', 'false', 'true']);
      expect(scrollIntoView).toHaveBeenCalled();
      expect(scrollIntoView.mock.contexts.at(-1)).toBe(document.getElementById('css'));
    });

    it('selects the tab containing the target element of an inactive panel and scrolls to it', async () => {
      const withTarget: MarkdownTab[] = [
        { label: 'A', id: 'a', html: '<p>a</p>' },
        { label: 'B', id: 'b', html: '<h3 id="deep">Deep</h3><p>b</p>' },
      ];
      const { fixture, tabEls } = setup(withTarget);
      fragment.set('deep');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(selected(tabEls)).toEqual(['false', 'true']);
      expect(scrollIntoView.mock.contexts.at(-1)).toBe(document.getElementById('deep'));
    });

    it('ignores fragments that match nothing in the group', async () => {
      const { fixture, tabEls } = setup();
      const outside = document.createElement('p');
      outside.id = 'elsewhere';
      document.body.appendChild(outside);
      for (const value of ['unknown', 'elsewhere']) {
        fragment.set(value);
        fixture.detectChanges();
        await fixture.whenStable();
      }
      expect(selected(tabEls)).toEqual(['true', 'false', 'false']);
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not move focus', async () => {
      const { fixture } = setup();
      const before = document.activeElement;
      fragment.set('css');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement).toBe(before);
    });

    it('writes the id of a clicked tab to the fragment for toc groups only', () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const toc = setup(tabs, { toc: true });
      toc.tabEls()[1].click();
      toc.fixture.detectChanges();
      expect(replaceState).toHaveBeenCalledTimes(1);
      expect(replaceState.mock.calls[0][2]).toMatch(/#javascript$/);
      expect(scrollIntoView).not.toHaveBeenCalled();

      replaceState.mockClear();
      const plain = setup(tabs, { toc: false });
      plain.tabEls()[1].click();
      plain.fixture.detectChanges();
      expect(replaceState).not.toHaveBeenCalled();
    });

    it('keeps keyboard navigation working in toc groups and updates the fragment', () => {
      const replaceState = vi.spyOn(window.history, 'replaceState');
      const { fixture, tabEls, press } = setup(tabs, { toc: true });
      tabEls()[0].focus();
      press(tabEls()[0], 'ArrowRight');
      fixture.detectChanges();
      expect(selected(tabEls)).toEqual(['false', 'true', 'false']);
      press(tabEls()[1], 'End');
      fixture.detectChanges();
      expect(selected(tabEls)).toEqual(['false', 'false', 'true']);
      expect(replaceState.mock.calls.at(-1)?.[2]).toMatch(/#css$/);
    });
  });

  describe('on the server', () => {
    it('renders the first tab selected with all panels and never touches the URL or scrolls', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          { provide: PLATFORM_ID, useValue: 'server' },
          { provide: TabFragment, useValue: { fragment: signal('css').asReadonly() } },
        ],
      });
      const replaceState = vi.spyOn(window.history, 'replaceState');
      scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView as unknown as typeof Element.prototype.scrollIntoView;
      const { el, tabEls, fixture } = setup(tabs, { toc: true });
      expect(tabEls().map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
      expect(el.textContent).toContain('css code');
      tabEls()[1].click();
      fixture.detectChanges();
      expect(replaceState).not.toHaveBeenCalled();
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });
});
