import { TestBed } from '@angular/core/testing';
import { FocusRingDemo } from './focus-ring-demo';

describe('FocusRingDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(FocusRingDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('should render three real buttons with ratios and text status', () => {
    const { el } = create();
    expect(el.querySelectorAll('button.fr-btn')).toHaveLength(3);
    const ratios = Array.from(el.querySelectorAll('.fr-ratio')).map((p) => p.textContent?.replace(/\s+/g, ' ').trim());
    expect(ratios[0]).toMatch(/^1\.\d\d:1✗ fails 3:1$/);
    expect(ratios[1]).toBe('Contrast depends on the browser');
    expect(ratios[2]).toMatch(/^\d+\.\d\d:1✓ passes 3:1$/);
  });

  it('should force all rings visible with the switch', () => {
    const { fixture, el } = create();
    const panel = el.querySelector('.fr-panel')!;
    expect(panel.classList.contains('fr-panel--all')).toBe(false);
    el.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
    fixture.detectChanges();
    expect(panel.classList.contains('fr-panel--all')).toBe(true);
  });

  it('should not contain a step navigation', () => {
    expect(create().el.querySelector('[role="tab"]')).toBeNull();
  });

  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });
});
