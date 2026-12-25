import { Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { TabsEnhance } from './tabs-enhance';

const group = (...labels: string[]) =>
  `<div class="tab-group" data-tabs>${labels
    .map(
      (label) =>
        `<div class="tab-group__item"><p class="tab-group__label">${label}</p>` +
        `<div class="tab-group__panel"><pre>${label} code</pre></div></div>`,
    )
    .join('')}</div>`;

@Component({
  imports: [TabsEnhance],
  template: `<div [innerHTML]="trusted()" [appTabsEnhance]="html()"></div>`,
})
class TestHost {
  private readonly sanitizer = inject(DomSanitizer);
  readonly html = signal(group('HTML', 'JavaScript', 'CSS'));
  readonly trusted = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.html()));
}

describe('TabsEnhance', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    TestBed.tick();
    const el: HTMLElement = fixture.nativeElement;
    const tabs = () => Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
    const panels = () => Array.from(el.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    const press = (target: HTMLElement, key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return { fixture, el, tabs, panels, press };
  }

  it('upgrades the group to the ARIA tabs pattern', async () => {
    const { el, tabs, panels } = await setup();
    const list = el.querySelector('[role="tablist"]');
    expect(list?.getAttribute('aria-label')).toBeTruthy();
    expect(tabs().map((tab) => tab.textContent)).toEqual(['HTML', 'JavaScript', 'CSS']);
    expect(tabs().map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    tabs().forEach((tab, i) => {
      expect(tab.getAttribute('aria-controls')).toBe(panels()[i].id);
      expect(panels()[i].getAttribute('aria-labelledby')).toBe(tab.id);
      expect(panels()[i].tabIndex).toBe(0);
    });
    expect(panels().map((panel) => panel.hidden)).toEqual([false, true, true]);
    expect(panels().map((panel) => panel.inert)).toEqual([false, true, true]);
    expect(el.querySelector('[data-tabs]')?.classList.contains('tab-group--enhanced')).toBe(true);
  });

  it('keeps a single tab stop when the panel content is focusable', async () => {
    const { fixture, panels } = await setup();
    fixture.componentInstance.html.set(group('A').replace('<pre>', '<pre tabindex="0">'));
    fixture.detectChanges();
    TestBed.tick();
    expect(panels()[0].hasAttribute('tabindex')).toBe(false);
  });

  it('moves selection with arrow keys, Home and End (wrapping)', async () => {
    const { tabs, panels, press } = await setup();
    tabs()[0].focus();
    press(tabs()[0], 'ArrowRight');
    expect(document.activeElement).toBe(tabs()[1]);
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
    expect(panels().map((panel) => panel.hidden)).toEqual([true, false, true]);
    press(tabs()[1], 'End');
    expect(document.activeElement).toBe(tabs()[2]);
    press(tabs()[2], 'ArrowRight');
    expect(document.activeElement).toBe(tabs()[0]);
    press(tabs()[0], 'ArrowLeft');
    expect(document.activeElement).toBe(tabs()[2]);
    press(tabs()[2], 'Home');
    expect(document.activeElement).toBe(tabs()[0]);
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  });

  it('selects a tab on click', async () => {
    const { tabs, panels } = await setup();
    tabs()[2].click();
    expect(tabs()[2].getAttribute('aria-selected')).toBe('true');
    expect(panels().map((panel) => panel.hidden)).toEqual([true, true, false]);
  });

  it('re-enhances with unique ids when the content changes', async () => {
    const { fixture, el, tabs } = await setup();
    const firstIds = tabs().map((tab) => tab.id);
    fixture.componentInstance.html.set(group('A', 'B') + group('C', 'D'));
    fixture.detectChanges();
    TestBed.tick();
    expect(tabs().map((tab) => tab.textContent)).toEqual(['A', 'B', 'C', 'D']);
    expect(el.querySelectorAll('[role="tablist"]')).toHaveLength(2);
    const ids = tabs().map((tab) => tab.id);
    expect(new Set([...ids, ...firstIds]).size).toBe(ids.length + firstIds.length);
  });

  it('leaves content without tab groups untouched', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.html.set('<p>Plain</p>');
    fixture.detectChanges();
    TestBed.tick();
    expect(el.querySelector('[role="tablist"]')).toBeNull();
  });
});
