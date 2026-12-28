import { TestBed } from '@angular/core/testing';
import { PreferenceProbe } from './preference-probe';
describe('PreferenceProbe', () => {
  let originalMatchMedia: typeof window.matchMedia;
  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });
  function mockMatchMedia(active: string[]) {
    window.matchMedia = ((query: string) => ({
      matches: active.includes(query),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
  }
  async function create() {
    const fixture = TestBed.createComponent(PreferenceProbe);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  it('should render a definition list with four rows', async () => {
    mockMatchMedia([]);
    const { el } = await create();
    expect(el.querySelectorAll('dl > div > dt')).toHaveLength(4);
    expect(el.querySelectorAll('dl > div > dd')).toHaveLength(4);
  });
  it('should show the real value of each query as text', async () => {
    mockMatchMedia(['(prefers-color-scheme: dark)']);
    const { el } = await create();
    const values = Array.from(el.querySelectorAll('dd')).map((dd) => dd.textContent?.trim());
    expect(values[0]).toContain('not active');
    expect(values[1]).toMatch(/●active$/);
    expect(values[1]).not.toContain('not');
  });
  it('should not use a live region', async () => {
    mockMatchMedia([]);
    const { el } = await create();
    expect(el.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  });
  it('should mark the demo root as English', async () => {
    mockMatchMedia([]);
    expect((await create()).el.getAttribute('lang')).toBe('en');
  });
});
