import { TestBed } from '@angular/core/testing';
import { ColorSchemeDemo } from './color-scheme-demo';

describe('ColorSchemeDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ColorSchemeDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const panel = (el: HTMLElement) => el.querySelector<HTMLElement>('.cs-panel')!;

  it('should render three radios inside a fieldset with System selected', () => {
    const { el } = create();
    const radios = Array.from(el.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    expect(el.querySelector('fieldset legend')).not.toBeNull();
    expect(radios.map((r) => r.checked)).toEqual([false, false, true]);
    expect(panel(el).style.colorScheme).toBe('light dark');
    expect(el.querySelector('pre')?.textContent).toContain('color-scheme: light dark');
  });

  it('should apply the chosen color-scheme to the panel and the code', () => {
    const { fixture, el } = create();
    const radios = Array.from(el.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    radios[1].click();
    fixture.detectChanges();
    expect(panel(el).style.colorScheme).toBe('dark');
    expect(el.querySelector('pre')?.textContent).toContain('color-scheme: dark;');
    radios[0].click();
    fixture.detectChanges();
    expect(panel(el).style.colorScheme).toBe('light');
  });

  it('should not contain a step navigation', () => {
    const { el } = create();
    expect(el.querySelector('[role="tab"], .cc-tab, [aria-label*="Schritt"]')).toBeNull();
  });

  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });
});
