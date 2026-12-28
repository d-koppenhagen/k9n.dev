import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { ContrastPreferenceDemo } from './contrast-preference-demo';
describe('ContrastPreferenceDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ContrastPreferenceDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  it('should render the switch, the card and the code block', () => {
    const { el } = create();
    expect(el.querySelector('input[role="switch"]')).not.toBeNull();
    expect(el.querySelector('.cp-card')).not.toBeNull();
    expect(el.querySelector('pre')?.textContent).toContain('@media (prefers-contrast: more)');
  });
  it('should switch the card to more contrast and state it as text', () => {
    const { fixture, el } = create();
    const card = el.querySelector('.cp-card')!;
    expect(card.classList.contains('cp-card--more')).toBe(false);
    el.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
    fixture.detectChanges();
    expect(card.classList.contains('cp-card--more')).toBe(true);
    expect(el.querySelector('.cp-status')?.textContent).toContain('More contrast');
  });
  it('should not contain a step navigation', () => {
    expect(create().el.querySelector('[role="tab"]')).toBeNull();
  });
  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });

  it('should announce the status when the user flips the switch and describe it with the hint', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    const toggle = el.querySelector<HTMLInputElement>('input[role="switch"]')!;
    expect(el.querySelector(`#${toggle.getAttribute('aria-describedby')}`)).not.toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(expect.stringContaining('More contrast'), { element: el });
  });
});
