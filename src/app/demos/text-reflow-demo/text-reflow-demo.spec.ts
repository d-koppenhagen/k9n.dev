import { TestBed } from '@angular/core/testing';
import { Announcer } from '../../services/announcer/announcer';
import { TextReflowDemo } from './text-reflow-demo';
describe('TextReflowDemo', () => {
  function create() {
    const fixture = TestBed.createComponent(TextReflowDemo);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  function setZoom(fixture: ReturnType<typeof create>['fixture'], el: HTMLElement, value: string) {
    const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    range.value = value;
    range.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  it('should render a labelled slider from 100 to 200 and two cards', () => {
    const { el } = create();
    const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    expect(range.min).toBe('100');
    expect(range.max).toBe('200');
    expect(el.querySelector('label[for="tr-zoom"]')).not.toBeNull();
    expect(el.querySelectorAll('.tr-card')).toHaveLength(2);
    expect(el.querySelector('.tr-status')?.textContent).toContain('everything is still visible');
  });
  it('should scale the font size of the cards and report cut-off text', () => {
    const { fixture, el } = create();
    setZoom(fixture, el, '200');
    expect(el.querySelector<HTMLElement>('.tr-cards')?.style.fontSize).toBe('200%');
    expect(el.querySelector('.tr-status')?.textContent).toContain('cuts off text');
    expect(el.querySelector('output')?.textContent).toContain('200 %');
  });
  it('should show the do/dont code and no step navigation', () => {
    const { el } = create();
    expect(el.querySelector('pre')?.textContent).toContain('overflow: hidden');
    expect(el.querySelector('[role="tab"]')).toBeNull();
  });
  it('should mark the demo root as English', () => {
    expect(create().el.getAttribute('lang')).toBe('en');
  });

  it('should announce only when the zoom crosses the cut-off threshold', () => {
    const { fixture, el } = create();
    const announce = vi.spyOn(TestBed.inject(Announcer), 'announce');
    setZoom(fixture, el, '110');
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(expect.stringContaining('cuts off text'), { element: el });
    setZoom(fixture, el, '150');
    expect(announce).toHaveBeenCalledTimes(1);
    setZoom(fixture, el, '100');
    expect(announce).toHaveBeenCalledTimes(2);
  });

  it('should not read the value twice: the slider has value text, the output is silent', () => {
    const { el } = create();
    expect(el.querySelector('output')?.getAttribute('aria-live')).toBe('off');
    expect(el.querySelector('input[type="range"]')?.getAttribute('aria-describedby')).toBe('tr-status');
  });
});
