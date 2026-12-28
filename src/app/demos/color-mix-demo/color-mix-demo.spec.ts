import { TestBed } from '@angular/core/testing';
import { ColorMixDemo } from './color-mix-demo';

describe('ColorMixDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ColorMixDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const tiles = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('.cm-tile'));

  it('should render a light and a dark card with ratios and a code block', () => {
    const { el } = create();
    expect(tiles(el).map((t) => t.style.colorScheme)).toEqual(['light', 'dark']);
    expect(el.querySelectorAll('.cm-ratio strong')).toHaveLength(2);
    expect(el.querySelector('pre')?.textContent).toContain('color-mix(');
    expect(el.querySelector('pre')?.textContent).toContain('70%');
  });

  it('should update the code and the dark ratio with the slider', () => {
    const { fixture, el } = create();
    const before = el.querySelectorAll('.cm-ratio strong')[1].textContent;
    const slider = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    slider.value = '60';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('pre')?.textContent).toContain('40%');
    expect(el.querySelectorAll('.cm-ratio strong')[1].textContent).not.toBe(before);
  });

  it('should pick a preset and state pass or fail as text', () => {
    const { fixture, el } = create();
    el.querySelector<HTMLButtonElement>('[aria-label="Orange"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[aria-label="Orange"]')?.getAttribute('aria-pressed')).toBe('true');
    for (const pill of Array.from(el.querySelectorAll('.cm-pill'))) {
      expect(pill.textContent).toMatch(/AA/);
    }
  });

  it('should not contain a step navigation', () => {
    expect(create().el.querySelector('[role="tab"]')).toBeNull();
  });

  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });
});
