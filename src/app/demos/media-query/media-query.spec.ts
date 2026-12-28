import { ApplicationRef, EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { mediaQuerySignal } from './media-query';

describe('mediaQuerySignal', () => {
  let listeners: ((event: MediaQueryListEvent) => void)[];
  let removeEventListener: ReturnType<typeof vi.fn>;
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    listeners = [];
    removeEventListener = vi.fn();
    originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn((query: string) => ({
      matches: true,
      media: query,
      addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.push(listener),
      removeEventListener,
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  function create(query: string) {
    return runInInjectionContext(TestBed.inject(EnvironmentInjector), () => {
      inject(ApplicationRef);
      return mediaQuerySignal(query);
    });
  }

  it('should be false before the first render and take the real value afterwards', () => {
    const value = create('(prefers-reduced-motion: reduce)');
    expect(value()).toBe(false);
    TestBed.inject(ApplicationRef).tick();
    expect(value()).toBe(true);
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('should follow changes of the media query', () => {
    const value = create('(prefers-contrast: more)');
    TestBed.inject(ApplicationRef).tick();
    listeners[0]({ matches: false } as MediaQueryListEvent);
    expect(value()).toBe(false);
    listeners[0]({ matches: true } as MediaQueryListEvent);
    expect(value()).toBe(true);
  });

  it('should remove the listener on destroy', () => {
    create('(forced-colors: active)');
    TestBed.inject(ApplicationRef).tick();
    TestBed.resetTestingModule();
    expect(removeEventListener).toHaveBeenCalledWith('change', listeners[0]);
  });
});
