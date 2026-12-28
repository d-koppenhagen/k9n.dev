import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { ReducedMotionDemo } from './reduced-motion-demo';
describe('ReducedMotionDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ReducedMotionDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  it('should start paused with two lanes and a switch', () => {
    const { el } = create();
    expect(el.querySelectorAll('.rm-lane')).toHaveLength(2);
    expect(el.querySelector('.rm-lanes')?.classList.contains('rm-lanes--playing')).toBe(false);
    expect(el.querySelector('button')?.textContent).toContain('Start animation');
    expect(el.querySelector('input[role="switch"]')).not.toBeNull();
  });
  it('should play and pause with the button', () => {
    const { fixture, el } = create();
    const button = el.querySelector('button')!;
    button.click();
    fixture.detectChanges();
    expect(el.querySelector('.rm-lanes')?.classList.contains('rm-lanes--playing')).toBe(true);
    expect(button.textContent).toContain('Pause animation');
    button.click();
    fixture.detectChanges();
    expect(el.querySelector('.rm-lanes')?.classList.contains('rm-lanes--playing')).toBe(false);
  });
  it('should simulate reduced motion with the switch and say so as text', () => {
    const { fixture, el } = create();
    const toggle = el.querySelector<HTMLInputElement>('input[role="switch"]')!;
    toggle.click();
    fixture.detectChanges();
    expect(el.querySelector('.rm-lanes')?.classList.contains('rm-lanes--reduced')).toBe(true);
    expect(el.querySelector('.rm-status')?.textContent).toContain('Reduction active');
  });
  it('should show the @media pattern and no step navigation', () => {
    const { el } = create();
    expect(el.querySelector('pre')?.textContent).toContain('prefers-reduced-motion: no-preference');
    expect(el.querySelector('[role="tab"]')).toBeNull();
  });
  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });

  it('should announce the status once when the user flips the switch', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    expect(announce).not.toHaveBeenCalled();
    el.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
    fixture.detectChanges();
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(expect.stringContaining('Reduction active'), { element: el });
  });

  it('should describe the switch with the hint and not announce play or pause', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    const toggle = el.querySelector('input[role="switch"]')!;
    expect(el.querySelector(`#${toggle.getAttribute('aria-describedby')}`)?.textContent).toContain('simulates');
    el.querySelector('button')!.click();
    fixture.detectChanges();
    expect(announce).not.toHaveBeenCalled();
  });
});
