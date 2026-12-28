import { TestBed } from '@angular/core/testing';
import { DemoCode } from './demo-code';
import { highlightCss } from './highlight-css';

describe('highlightCss', () => {
  it('should split a declaration into property, function, color and plain tokens', () => {
    const tokens = highlightCss('color: contrast-color(#ffd800);');
    expect(tokens.map((t) => [t.kind, t.text])).toEqual([
      ['prop', 'color'],
      ['plain', ': '],
      ['fn', 'contrast-color'],
      ['plain', '('],
      ['num', '#ffd800'],
      ['plain', ');'],
    ]);
  });

  it('should recognise at-rules and selectors and keep all text', () => {
    const code = '@media (prefers-contrast: more) {\n  :root { --border: 2px solid #000; }\n}';
    const tokens = highlightCss(code);
    expect(tokens[0]).toEqual({ text: '@media', kind: 'at' });
    expect(tokens.find((t) => t.kind === 'sel')?.text).toBe(':root');
    expect(tokens.map((t) => t.text).join('')).toBe(code);
  });

  it('should treat <placeholders> as comments', () => {
    expect(highlightCss('<background>')).toEqual([{ text: '<background>', kind: 'cmt' }]);
  });
});

describe('DemoCode', () => {
  it('should render tokens as text and never as HTML', () => {
    const fixture = TestBed.createComponent(DemoCode);
    fixture.componentRef.setInput('tokens', [
      { text: '<img src=x onerror=alert(1)>', kind: 'cmt' },
      { text: ' ok', kind: 'plain' },
    ]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('pre')?.textContent).toBe('<img src=x onerror=alert(1)> ok');
    expect(host.querySelectorAll('.tok--cmt')).toHaveLength(1);
  });
  it('should mark the demo root as English', () => {
    const fixture = TestBed.createComponent(DemoCode);
    fixture.componentRef.setInput('tokens', []);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).getAttribute('lang')).toBe('en');
  });
});
