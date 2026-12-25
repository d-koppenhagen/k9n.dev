import { TestBed } from '@angular/core/testing';
import { MarkdownTab, MarkdownTabs } from './markdown-tabs';

describe('MarkdownTabs', () => {
  const tabs: MarkdownTab[] = [
    { label: 'HTML', html: '<pre class="shiki" style="color:#fff"><code>html code</code></pre>' },
    { label: 'JavaScript', html: '<pre class="shiki"><code>js code</code></pre>' },
    { label: 'CSS', html: '<pre class="shiki"><code>css code</code></pre>' },
  ];

  function setup(input: MarkdownTab[] = tabs) {
    const fixture = TestBed.createComponent(MarkdownTabs);
    fixture.componentRef.setInput('tabs', input);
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
    fixture.componentRef.setInput('tabs', [{ label: 'Only', html: '<pre>one</pre>' }]);
    fixture.detectChanges();
    expect(tabEls().map((tab) => tab.textContent?.trim())).toEqual(['Only']);
    expect(el.querySelector('[role="tabpanel"]')?.textContent).toBe('one');
  });
});
