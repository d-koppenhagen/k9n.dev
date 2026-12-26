import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Keywords } from './keywords';
import { KeywordLinkOptions } from '../keyword-link/keyword-link';

describe('Keywords', () => {
  function setup(keywords: KeywordLinkOptions[], ariaLabel?: string) {
    TestBed.configureTestingModule({ imports: [Keywords], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Keywords);
    fixture.componentRef.setInput('keywords', keywords);
    if (ariaLabel) {
      fixture.componentRef.setInput('ariaLabel', ariaLabel);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('should render one list item with a link per keyword and pass options through', () => {
    const el = setup([
      { text: 'Angular', link: '/blog', queryParams: { tags: 'Angular' }, ariaLabel: 'A', title: 'T' },
      { text: 'TypeScript', link: '/blog' },
    ]);
    const links = el.querySelectorAll('li app-keyword-link a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('/blog?tags=Angular');
    expect(links[0].getAttribute('aria-label')).toBe('A');
    expect(links[0].getAttribute('title')).toBe('T');
  });

  it('should apply the given list label', () => {
    const el = setup([{ text: 'Angular', link: '/blog' }], 'Schlagwörter');
    expect(el.querySelector('ul')?.getAttribute('aria-label')).toBe('Schlagwörter');
  });

  it('should render nothing when there are no keywords', () => {
    expect(setup([]).querySelector('ul')).toBeNull();
  });
});
