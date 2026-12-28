import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Service, inject } from '@angular/core';

export interface AnnounceOptions {
  /**
   * Element the message belongs to. Its `lang` decides the voice, so pass it whenever the
   * content language differs from the page language (e.g. the English demos on German pages).
   */
  element?: HTMLElement;
  /** Interrupts the screen reader (`high` / `assertive`). Default is polite (`normal`). */
  assertive?: boolean;
}

/** `ariaNotify()` is not part of the TypeScript DOM typings yet. */
interface AriaNotifyTarget {
  ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
}

const LIVE_ELEMENT_SELECTOR = '.cdk-live-announcer-element';

/**
 * Announces a status message to screen readers without moving focus.
 *
 * Progressive enhancement: uses native `ariaNotify()` where the browser has it and falls back to the
 * CDK `LiveAnnouncer` (a visually hidden `aria-live` region) otherwise. A feature check only proves the
 * browser ships the method, so keep announcements short and rare.
 * Use it for results of a user action that are otherwise only visible. Do not announce initial state.
 */
@Service()
export class Announcer {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly liveAnnouncer = inject(LiveAnnouncer);

  announce(message: string, options: AnnounceOptions = {}): void {
    if (!this.isBrowser || !message) return;

    const target = (options.element ?? this.document) as AriaNotifyTarget;
    if (typeof target.ariaNotify === 'function') {
      target.ariaNotify(message, { priority: options.assertive ? 'high' : 'normal' });
      return;
    }
    this.announceViaLiveRegion(message, options);
  }

  private announceViaLiveRegion(message: string, options: AnnounceOptions): void {
    // The CDK creates its live region on the first injection. It has no language of its own,
    // so mirror the language of the announcing content.
    const lang = options.element?.closest('[lang]')?.getAttribute('lang');
    const region = this.document.querySelector(LIVE_ELEMENT_SELECTOR);
    if (lang) {
      region?.setAttribute('lang', lang);
    } else {
      region?.removeAttribute('lang');
    }
    void this.liveAnnouncer.announce(message, options.assertive ? 'assertive' : 'polite');
  }
}
