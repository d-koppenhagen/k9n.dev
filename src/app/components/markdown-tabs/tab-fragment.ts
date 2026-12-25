import { PLATFORM_ID, Service, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, NavigationSkipped, NavigationSkippedCode, Router } from '@angular/router';

/**
 * The URL fragment of the current Router URL (without `#`), `null` if there is none.
 * Every navigation to a fragment notifies, also one to the same fragment again: a tab click of a
 * `toc` group changes the URL via `history.replaceState`, so a later link to the fragment the Router
 * already holds is an ignored same-URL navigation (`NavigationSkipped`) that must still select the tab.
 * Always `null` on the server: there is no fragment during prerendering, tabs are
 * selected after hydration.
 */
@Service()
export class TabFragment {
  private readonly router = inject(Router);
  private readonly state = signal<string | null>(null, { equal: () => false });

  readonly fragment = this.state.asReadonly();

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }
    this.state.set(this.fragmentOf(this.router.url));
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.state.set(this.fragmentOf(event.urlAfterRedirects));
      } else if (event instanceof NavigationSkipped && event.code === NavigationSkippedCode.IgnoredSameUrlNavigation) {
        this.state.set(this.fragmentOf(event.url));
      }
    });
  }

  private fragmentOf(url: string): string | null {
    try {
      return this.router.parseUrl(url).fragment || null;
    } catch {
      return null;
    }
  }
}
