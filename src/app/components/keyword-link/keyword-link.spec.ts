import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KeywordLink } from './keyword-link';

describe('KeywordLink', () => {
  function setup(inputs: Record<string, unknown>) {
    TestBed.configureTestingModule({ imports: [KeywordLink], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(KeywordLink);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('a') as HTMLAnchorElement;
  }

  it('should render the text and pass link and query params to the router', () => {
    const link = setup({ text: 'Angular', link: '/blog', queryParams: { tags: 'Angular' } });
    expect(link.textContent?.trim()).toBe('Angular');
    expect(link.getAttribute('href')).toBe('/blog?tags=Angular');
  });

  it('should pass through aria-label and title', () => {
    const link = setup({ text: 'Angular', link: '/blog', ariaLabel: 'Label', title: 'Tooltip' });
    expect(link.getAttribute('aria-label')).toBe('Label');
    expect(link.getAttribute('title')).toBe('Tooltip');
  });

  it('should omit aria-label and title when not provided', () => {
    const link = setup({ text: 'Angular', link: '/blog' });
    expect(link.hasAttribute('aria-label')).toBe(false);
    expect(link.hasAttribute('title')).toBe(false);
  });
});
