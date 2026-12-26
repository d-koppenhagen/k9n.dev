import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Card } from '../card/card';

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

/**
 * Table of contents in two presentations:
 * - Desktop (≥ 1024px): inline card in the article sidebar (rail morph driven
 *   by ArticleDetailLayout).
 * - Mobile: floating "Contents" button that opens the list in a modal
 *   <dialog> (bottom sheet). Opening/closing uses invoker commands
 *   (commandfor/command) with a small JS fallback for older browsers.
 */
@Component({
  selector: 'app-table-of-contents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Card, NgTemplateOutlet],
  templateUrl: './table-of-contents.html',
  styleUrl: './table-of-contents.css',
})
export class TableOfContents {
  readonly headings = input<Heading[]>([]);

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  /** Fallback for browsers without invoker commands (commandfor/command). */
  protected openDialog(): void {
    if (!this.supportsInvokerCommands()) {
      this.dialog()?.nativeElement.showModal();
    }
  }

  /** Fallback for browsers without invoker commands (commandfor/command). */
  protected closeDialog(): void {
    if (!this.supportsInvokerCommands()) {
      this.dialog()?.nativeElement.close();
    }
  }

  /**
   * Closes the dialog once a heading link was activated. The router then
   * scrolls to the fragment and the app moves focus to the heading.
   */
  protected closeDialogAfterNavigation(event: Event): void {
    if (event.target instanceof Element && event.target.closest('a')) {
      this.dialog()?.nativeElement.close();
    }
  }

  private supportsInvokerCommands(): boolean {
    return typeof HTMLButtonElement !== 'undefined' && 'command' in HTMLButtonElement.prototype;
  }
}
