import { TestBed } from '@angular/core/testing';
import { FutureFeature } from './future-feature';

describe('FutureFeature', () => {
  function create(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(FutureFeature);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should render the html children and the title as accessible name', () => {
    const el = create({
      title: 'contrast-color()',
      children: [
        { type: 'html', html: '<p>Erster</p>' },
        { type: 'html', html: '<p>Zweiter</p>' },
      ],
    });
    expect(el.querySelectorAll('.future-feature__body p')).toHaveLength(2);
    const aside = el.querySelector('aside');
    const titleId = el.querySelector('.future-feature__title')?.id;
    expect(aside?.getAttribute('aria-labelledby')).toBe(titleId);
  });

  it('should show the status badge as text and honour a custom badge', () => {
    expect(create({ title: 'x', status: 'baseline' }).querySelector('.future-feature__badge')?.textContent).toBe('Baseline');
    expect(create({ title: 'x', status: 'progress' }).querySelector('.future-feature__badge')?.textContent).toBe('In progress');
    expect(create({ title: 'x', badge: 'Chrome 140' }).querySelector('.future-feature__badge')?.textContent).toBe('Chrome 140');
  });

  it('should render a safe external link only when href is set', () => {
    expect(create({ title: 'x' }).querySelector('a')).toBeNull();
    const link = create({ title: 'x', href: 'https://developer.mozilla.org/' }).querySelector('a');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.textContent).toContain('Learn more');
    expect(link?.querySelector('.visually-hidden')).not.toBeNull();
    expect(link?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
  it('should mark the demo root as English', () => {
    expect(create({ title: 'x' }).getAttribute('lang')).toBe('en');
  });
});
