import { afterNextRender, DestroyRef, inject, type Signal, signal } from '@angular/core';

/**
 * Live value of a media query as a signal. Call it in an injection context.
 * It is `false` on the server and until the first render in the browser.
 */
export function mediaQuerySignal(query: string): Signal<boolean> {
  const matches = signal(false);
  const destroyRef = inject(DestroyRef);

  afterNextRender(() => {
    if (typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    matches.set(list.matches);
    const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
    list.addEventListener('change', onChange);
    destroyRef.onDestroy(() => list.removeEventListener('change', onChange));
  });

  return matches.asReadonly();
}
