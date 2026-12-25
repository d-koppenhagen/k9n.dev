import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TabGroup, TabItem } from './tab-group';
import { TabPanelContent } from './tab-panel-content';

@Component({
  imports: [TabGroup, TabPanelContent],
  template: `
    <app-tab-group [tabs]="tabs" label="Example" [(selected)]="selected">
      <ng-template appTabPanel="one">First panel</ng-template>
      <ng-template appTabPanel="two">Second panel</ng-template>
      <ng-template appTabPanel="three">Third panel</ng-template>
    </app-tab-group>
  `,
})
class TestHost {
  tabs: TabItem[] = [
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two' },
    { value: 'three', label: 'Three', disabled: true },
  ];
  selected = signal<string | undefined>(undefined);
}

describe('TabGroup', () => {
  function setup() {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    return { fixture, el };
  }

  function tabs(el: HTMLElement) {
    return Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
  }

  it('exposes the tablist, tabs and panels with ARIA roles', () => {
    const { el } = setup();
    const list = el.querySelector('[role="tablist"]');
    expect(list?.getAttribute('aria-label')).toBe('Example');
    expect(tabs(el).length).toBe(3);
    expect(el.querySelectorAll('[role="tabpanel"]').length).toBe(3);
  });

  it('selects the first enabled tab by default and makes only its panel active', () => {
    const { el } = setup();
    const [one, two] = tabs(el);
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(two.getAttribute('aria-selected')).toBe('false');
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    expect(panels.map((panel) => panel.hasAttribute('inert'))).toEqual([false, true, true]);
    expect(panels[0].textContent).toContain('First panel');
  });

  it('renders template panels lazily and html panels eagerly', () => {
    const { el } = setup();
    expect(el.textContent).toContain('First panel');
    expect(el.textContent).not.toContain('Second panel');
    const fixture = TestBed.createComponent(TabGroup);
    fixture.componentRef.setInput('label', 'Html');
    fixture.componentRef.setInput('tabs', [
      { value: 'a', label: 'A', html: '<p>Alpha</p>' },
      { value: 'b', label: 'B', html: '<p>Beta</p>' },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Alpha');
    expect(fixture.nativeElement.textContent).toContain('Beta');
  });
  it('links each tab to its panel via aria-controls and aria-labelledby', () => {
    const { el } = setup();
    const [one] = tabs(el);
    const panel = el.querySelector(`#${one.getAttribute('aria-controls')}`);
    expect(panel?.getAttribute('aria-labelledby')).toBe(one.id);
  });

  it('selects a tab on click and updates the model', async () => {
    const { fixture, el } = setup();
    tabs(el)[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.selected()).toBe('two');
    expect(tabs(el)[1].getAttribute('aria-selected')).toBe('true');
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
    expect(panels[1].hasAttribute('inert')).toBe(false);
    expect(panels[0].hasAttribute('inert')).toBe(true);
  });

  it('marks disabled tabs with aria-disabled', () => {
    const { el } = setup();
    expect(tabs(el)[2].getAttribute('aria-disabled')).toBe('true');
  });

  it('uses a roving tabindex', () => {
    const { el } = setup();
    const [one, two] = tabs(el);
    expect(one.getAttribute('tabindex')).toBe('0');
    expect(two.getAttribute('tabindex')).toBe('-1');
  });

  it('sets a given tab id on the role="tab" element and generates unique ids otherwise', () => {
    const fixture = TestBed.createComponent(TabGroup);
    fixture.componentRef.setInput('label', 'Ids');
    fixture.componentRef.setInput('tabs', [
      { value: 'a', id: 'vue-3', label: 'A', html: '<p>Alpha</p>' },
      { value: 'b', label: 'B', html: '<p>Beta</p>' },
    ]);
    fixture.detectChanges();
    const [a, b] = tabs(fixture.nativeElement);
    expect(a.id).toBe('vue-3');
    expect(b.id).toMatch(/^app-tab-group-\d+-tab-b$/);
    const panel = fixture.nativeElement.querySelector(`#${a.getAttribute('aria-controls')}`);
    expect(panel?.getAttribute('aria-labelledby')).toBe('vue-3');
  });
});
