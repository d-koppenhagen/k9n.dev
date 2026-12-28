import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { ForcedColorsDemo } from './forced-colors-demo';
describe('ForcedColorsDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(ForcedColorsDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  it('should render the switch, two real buttons and the swatch', () => {
    const { el } = create();
    expect(el.querySelector('input[role="switch"]')).not.toBeNull();
    expect(el.querySelectorAll('button')).toHaveLength(2);
    expect(el.querySelector('.fc-swatch')).not.toBeNull();
    expect(el.querySelector('pre')?.textContent).toContain('forced-color-adjust: none');
  });
  it('should toggle the simulation and describe it as text', () => {
    const { fixture, el } = create();
    const stage = el.querySelector('.fc-stage')!;
    expect(stage.classList.contains('fc-stage--forced')).toBe(false);
    el.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
    fixture.detectChanges();
    expect(stage.classList.contains('fc-stage--forced')).toBe(true);
    expect(el.querySelector('.fc-status')?.textContent).toContain('Forced colours');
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
    expect(announce).toHaveBeenCalledWith(expect.stringContaining('Forced colours'), { element: el });
  });
});
