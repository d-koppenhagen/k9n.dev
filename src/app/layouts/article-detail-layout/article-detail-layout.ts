import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';

/**
 * Rich article layout with optional hero image and sidebar.
 * Uses content projection with named slots:
 * - [slot="hero"] — Optional full-width hero image
 * - [slot="header"] — Centered header (date, title, author, tags)
 * - [slot="content"] — Main content column (markdown, banners)
 * - [slot="sidebar"] — Sidebar column (TOC). Rendered before the content in
 *   the DOM (logical focus order) together with a skip link to the content.
 *
 * Used by: BlogDetailPage
 */
@Component({
  selector: 'app-article-detail-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './article-detail-layout.html',
  styleUrl: './article-detail-layout.css',
  host: {
    '[class.article-detail-layout--with-sidebar]': 'showSidebar()',
  },
})
export class ArticleDetailLayout {
  readonly showSidebar = input(true);

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  /**
   * Moves focus to the content column. A plain `#article-content` href would
   * resolve against <base href> and trigger a full navigation, so the default
   * is prevented (same approach as the global "skip to content" link).
   */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.content().nativeElement.focus();
  }
}
