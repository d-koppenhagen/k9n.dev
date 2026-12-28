import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Announcer } from '../../services/announcer/announcer';
import { Theme } from '../../services/theme/theme';
import { GISCUS_CONFIG } from '../../config/giscus.config';

type CommentsState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Comment section backed by GitHub Discussions (giscus).
 * Nothing is requested from giscus.app or GitHub until the visitor clicks the button.
 */
@Component({
  selector: 'app-comments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './comments.html',
  styleUrl: './comments.css',
})
export class Comments {
  /** Post slug. Used as discussion key, so all locales of a post share one thread. */
  readonly slug = input.required<string>();

  private readonly injector = inject(Injector);
  private readonly theme = inject(Theme);
  private readonly announcer = inject(Announcer);
  private readonly localeId = inject(LOCALE_ID);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly container = viewChild<ElementRef<HTMLElement>>('container');

  protected readonly state = signal<CommentsState>('idle');
  protected readonly configured = Boolean(GISCUS_CONFIG.repoId && GISCUS_CONFIG.categoryId);
  protected readonly busy = computed(() => this.state() === 'loading');

  protected readonly announceLoaded = $localize`:status message|Comments finished loading@@comments.announce.loaded:Kommentare geladen.`;
  protected readonly announceFailed = $localize`:status message|Comments failed to load@@comments.announce.failed:Kommentare konnten nicht geladen werden.`;

  constructor() {
    effect(() => {
      const theme = this.theme.theme();
      const container = this.container()?.nativeElement;
      if (container && this.state() === 'ready') {
        // Lazy chunk is already loaded once the state is `ready`.
        void import('./giscus').then(({ Giscus }) => this.injector.get(Giscus).setTheme(container, theme));
      }
    });
  }

  protected async loadComments(): Promise<void> {
    const container = this.container()?.nativeElement;
    if (!container || this.state() === 'loading') return;
    this.state.set('loading');
    try {
      const { Giscus } = await import('./giscus');
      await this.injector.get(Giscus).load(container, {
        term: `blog/${this.slug()}`,
        lang: this.localeId.startsWith('en') ? 'en' : 'de',
        theme: this.theme.theme(),
      });
      this.state.set('ready');
      this.announcer.announce(this.announceLoaded, { element: this.host.nativeElement });
    } catch {
      container.replaceChildren();
      this.state.set('error');
      this.announcer.announce(this.announceFailed, { element: this.host.nativeElement });
    }
  }
}
