import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { ContrastColorDemo } from './contrast-color-demo';

describe('ContrastColorDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ContrastColorDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const click = (fixture: ReturnType<typeof create>['fixture'], button: HTMLElement) => {
    button.click();
    fixture.detectChanges();
  };

  it('should create with the fixed and the automatic card and their code', () => {
    const { el } = create();
    expect(el.querySelectorAll('.cc-col')).toHaveLength(2);
    const code = Array.from(el.querySelectorAll('pre')).map((p) => p.textContent);
    expect(code[0]).toContain('color: white;');
    expect(code[1]).toContain('contrast-color(#ffd800)');
  });

  it('should not contain a step navigation or tabs', () => {
    const { el } = create();
    expect(el.querySelector('[role="tab"], .cc-tab')).toBeNull();
    expect(el.querySelector('input[type="range"]')).toBeNull();
  });

  it('should update ratio and AA pill when the preset yellow is chosen', () => {
    const { fixture, el } = create();
    const ratios = () => Array.from(el.querySelectorAll('.cc-ratio strong')).map((s) => s.textContent);
    click(fixture, el.querySelector<HTMLButtonElement>('[aria-label="Red"]')!);
    const redRatios = ratios();
    click(fixture, el.querySelector<HTMLButtonElement>('[aria-label="Yellow"]')!);
    expect(ratios()).not.toEqual(redRatios);
    // fixed white text on yellow fails AA, automatic text passes; both are also stated as text
    const pills = Array.from(el.querySelectorAll('.cc-pill'));
    expect(pills.map((p) => p.classList.contains('cc-pill--ok'))).toEqual([false, true]);
    expect(pills.map((p) => p.textContent?.trim())).toEqual(['✗ below AA', '✓ passes AA']);
    expect(el.querySelector('[aria-label="Yellow"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should give every preset button an accessible name', () => {
    const { el } = create();
    for (const swatch of Array.from(el.querySelectorAll('.cc-swatch'))) {
      expect(swatch.getAttribute('aria-label')).toBeTruthy();
    }
  });

  it('should mark the demo root as English', () => {
    const { el } = create();
    expect(el.getAttribute('lang')).toBe('en');
  });

  it('should announce the results only when a card flips between passing and failing AA', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    // yellow (start): fixed fails, automatic passes. Dark blue: both pass -> change
    click(fixture, el.querySelector<HTMLButtonElement>('[aria-label="Dark blue"]')!);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce.mock.calls[0][0]).toContain('passes AA');
    expect(announce.mock.calls[0][1]).toEqual({ element: el });
    // red: fixed white also passes AA -> same outcome as dark blue, no new announcement
    click(fixture, el.querySelector<HTMLButtonElement>('[aria-label="Red"]')!);
    expect(announce).toHaveBeenCalledTimes(1);
    // back to yellow: fixed fails again -> announced
    click(fixture, el.querySelector<HTMLButtonElement>('[aria-label="Yellow"]')!);
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce.mock.calls[1][0]).toContain('below AA');
  });
});
