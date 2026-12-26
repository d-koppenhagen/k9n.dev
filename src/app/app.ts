import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  viewChild,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser, ViewportScroller } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { Navigation } from './components/navigation/navigation';
import { Footer } from './components/footer/footer';
import { CookieBanner } from './components/cookie-banner/cookie-banner';
import { MetaManager } from './services/meta/meta';
import { Analytics } from './services/analytics/analytics';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Navigation, Footer, CookieBanner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly metaService = inject(MetaManager);
  private readonly analytics = inject(Analytics);
  private readonly viewportScroller = inject(ViewportScroller);

  protected readonly mainContent = viewChild<ElementRef<HTMLElement>>('mainContent');
  protected readonly routeAnnouncement = signal('');
  protected readonly showCookieBanner = signal(false);

  private routerSubscription: Subscription | null = null;
  private previousPath = '';

  constructor() {
    this.metaService.injectWebsiteJsonLd();
    this.metaService.injectPublicationLink();

    if (isPlatformBrowser(this.platformId)) {
      const consent = this.analytics.getConsent();
      this.showCookieBanner.set(consent === null);
      this.analytics.initIfConsented();
    }
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Offset the router's anchor scrolling by the sticky header height so that
    // fragment targets (e.g. table-of-contents links) are not hidden behind
    // the header. `scroll-padding-top` only covers native hash loads; the
    // router scrolls programmatically via scrollIntoView, which ignores it.
    // The offset is read live from the rendered header so it stays correct
    // across breakpoints. The extra gap matches --space-md (1rem).
    this.viewportScroller.setOffset(() => {
      const header = document.querySelector<HTMLElement>('header.site-header');
      const headerHeight = header?.offsetHeight ?? 0;
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const gap = rootFontSize; // --space-md: 1rem
      return [0, headerHeight + gap];
    });

    this.previousPath = this.router.url.split('?')[0];

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const newPath = event.urlAfterRedirects.split(/[?#]/)[0];
        // Skip focus/announcement when only query params or the fragment
        // changed (e.g. filters, table-of-contents links).
        if (newPath !== this.previousPath) {
          this.previousPath = newPath;
          this.handleRouteChange();
        } else {
          this.focusFragmentTarget(event.urlAfterRedirects);
        }
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
  }

  protected skipToContent(event: Event): void {
    event.preventDefault();
    const mainEl = this.mainContent()?.nativeElement;
    if (mainEl) {
      mainEl.focus();
    }
  }

  /**
   * In-page navigation (e.g. a table-of-contents link): move keyboard focus to
   * the target so the next Tab continues from there instead of from the link.
   * The router already scrolls (anchorScrolling), so focusing must not scroll.
   * Non-focusable targets such as headings get tabindex="-1".
   */
  private focusFragmentTarget(url: string): void {
    const fragment = this.router.parseUrl(url).fragment;
    if (!fragment) {
      return;
    }
    const target = document.getElementById(fragment);
    if (!target) {
      return;
    }
    if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
  }

  private handleRouteChange(): void {
    const mainEl = this.mainContent()?.nativeElement;
    if (mainEl) {
      mainEl.focus({ preventScroll: true });
    }

    const pageTitle = this.titleService.getTitle() || $localize`:route announcement|Default page loaded announcement@@app.route.pageLoaded:Seite geladen`;
    this.routeAnnouncement.set(pageTitle);
  }

  protected handleCookieConsent(accepted: boolean): void {
    this.analytics.setConsent(accepted);
    this.showCookieBanner.set(false);
  }
}
