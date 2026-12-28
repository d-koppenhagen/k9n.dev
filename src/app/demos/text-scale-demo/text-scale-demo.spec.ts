import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { TextScaleDemo } from './text-scale-demo';

describe('TextScaleDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(TextScaleDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const app = (el: HTMLElement) => el.querySelector<HTMLElement>('.ts-app')!;
  const native = (el: HTMLElement) => el.querySelector<HTMLElement>('.ts-navbar')!;
  const buttons = (el: HTMLElement) => el.querySelectorAll<HTMLButtonElement>('.ts-step');

  it('should create with 100 % and a labelled device group', () => {
    const { el } = create();
    expect(el.querySelector('.ts-value')?.textContent?.trim()).toBe('100 %');
    expect(el.querySelector('[role="group"].ts-device')?.getAttribute('aria-label')).toContain('100');
    expect(el.querySelector('.ts-value')?.getAttribute('aria-live')).toBe('off');
  });

  it('should change the native root and the live read-out with + and -', () => {
    const { fixture, el } = create();
    const [smaller, larger] = Array.from(buttons(el));
    larger.click();
    larger.click();
    fixture.detectChanges();
    expect(el.querySelector('.ts-value')?.textContent?.trim()).toBe('120 %');
    expect(native(el).style.fontSize).toBe('0.9rem');
    smaller.click();
    fixture.detectChanges();
    expect(el.querySelector('.ts-value')?.textContent?.trim()).toBe('110 %');
  });

  it('should only scale the web content when the switch is on', () => {
    const { fixture, el } = create();
    buttons(el)[1].click();
    buttons(el)[1].click();
    fixture.detectChanges();
    expect(app(el).style.fontSize).toBe('0.75rem');
    expect(el.querySelector('.ts-status-text')?.textContent).toContain('100 %');

    const toggle = el.querySelector<HTMLInputElement>('input[role="switch"]')!;
    toggle.click();
    fixture.detectChanges();
    expect(app(el).style.fontSize).toBe('0.9rem');
    expect(el.querySelector('.ts-status-text strong')?.textContent).toBe('120 %');
    expect(el.querySelector('.ts-device')?.getAttribute('aria-label')).toContain('120');
  });

  it('should disable the buttons at the limits', () => {
    const { fixture, el } = create();
    for (let i = 0; i < 12; i++) buttons(el)[1].click();
    fixture.detectChanges();
    expect(buttons(el)[1].disabled).toBe(true);
    expect(el.querySelector('.ts-value')?.textContent?.trim()).toBe('200 %');
  });

  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });

  it('should announce the outcome after a stepper click and after the switch, not via the value output', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    buttons(el)[1].click();
    fixture.detectChanges();
    expect(announce).toHaveBeenLastCalledWith(expect.stringContaining('ignores the OS: text stays at 100 percent'), { element: el });
    el.querySelector<HTMLInputElement>('input[role="switch"]')!.click();
    fixture.detectChanges();
    expect(announce).toHaveBeenLastCalledWith(expect.stringContaining('follows the OS: text 110 percent'), { element: el });
    expect(announce).toHaveBeenCalledTimes(2);
  });
});
