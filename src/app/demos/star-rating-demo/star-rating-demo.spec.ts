import { TestBed } from '@angular/core/testing';
import { StarRatingDemo } from './star-rating-demo';

describe('StarRatingDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(StarRatingDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('should show the rating as text and hide the stars from assistive technology', () => {
    const { el } = create();
    expect(el.querySelector('output')?.textContent).toBe('3 of 5 stars');
    const stars = Array.from(el.querySelectorAll('.sr-stars'));
    expect(stars).toHaveLength(2);
    for (const s of stars) {
      expect(s.getAttribute('aria-hidden')).toBe('true');
      expect(s.querySelectorAll('.sr-star--filled')).toHaveLength(3);
    }
  });

  it('should update stars and text when the range changes', () => {
    const { fixture, el } = create();
    const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    range.value = '5';
    range.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector('output')?.textContent).toBe('5 of 5 stars');
    expect(el.querySelectorAll('.sr-star--empty')).toHaveLength(0);
  });

  it('should state fail and pass as text with computed ratios', () => {
    const { el } = create();
    const rows = Array.from(el.querySelectorAll('.sr-ratio')).map((p) => p.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows[0]).toMatch(/^1\.\d\d:1 \/ 1\.\d\d:1✗ fails 3:1$/);
    expect(rows[1]).toMatch(/✓ passes 3:1$/);
  });

  it('should not contain a step navigation', () => {
    expect(create().el.querySelector('[role="tab"]')).toBeNull();
  });

  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });

  it('should expose the rating as value text of the slider and keep the output silent', () => {
    const { el } = create();
    const range = el.querySelector('input[type="range"]')!;
    expect(range.getAttribute('aria-valuetext')).toBe('3 of 5 stars');
    expect(el.querySelector('output')?.getAttribute('aria-live')).toBe('off');
    expect(el.querySelector(`label[for="${range.id}"]`)?.textContent).toBe('Rating');
  });
});
