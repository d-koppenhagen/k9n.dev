import { TestBed } from '@angular/core/testing';
import { DemoCode } from './demo-code';

describe('DemoCode', () => {
  async function create(code: string) {
    const fixture = TestBed.createComponent(DemoCode);
    fixture.componentRef.setInput('code', code);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('should show the code as plain text before highlighting, in a focusable block', async () => {
    const { el } = await create('color: red;\nbackground: blue;');
    const pre = el.querySelector('pre')!;
    expect(pre.classList.contains('shiki')).toBe(true);
    expect(pre.getAttribute('tabindex')).toBe('0');
    expect(pre.textContent).toBe('color: red;\nbackground: blue;');
  });

  it('should highlight with the shiki theme of the Markdown fences and keep the text', async () => {
    const code = '@media (forced-colors: active) {\n  .a { color: red; }\n}';
    const { fixture, el } = await create(code);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('pre')?.style.backgroundColor).not.toBe('');
    });
    const pre = el.querySelector('pre')!;
    expect(el.querySelectorAll('.line')).toHaveLength(3);
    expect(pre.textContent).toBe(code);
    expect(el.querySelector<HTMLElement>('.line span')?.style.color).not.toBe('');
  });

  it('should update the highlighted code when the input changes', async () => {
    const { fixture, el } = await create('color: red;');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('pre')?.style.backgroundColor).not.toBe('');
    });
    fixture.componentRef.setInput('code', 'color: blue;');
    fixture.detectChanges();
    expect(el.querySelector('pre')?.textContent).toBe('color: blue;');
  });
});
