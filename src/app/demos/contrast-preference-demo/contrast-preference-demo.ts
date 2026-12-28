import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';
import { mediaQuerySignal } from '../media-query/media-query';
const CODE = `.card {
  color: #6b7280;
  border: 1px solid #e5e7eb;
}
@media (prefers-contrast: more) {
  .card {
    color: #000;
    border: 2px solid #000;
  }
}`;
const MORE_STATUS = 'More contrast: black text, 2 px black border.';
const DEFAULT_STATUS = 'Default: light grey text, thin border.';

/** A card that gets more contrast when `prefers-contrast: more` is on (simulated with a switch). */
@Component({
  selector: 'app-contrast-preference-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './contrast-preference-demo.html',
  styleUrl: './contrast-preference-demo.css',
  host: { lang: 'en' },
})
export class ContrastPreferenceDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly realMore = mediaQuerySignal('(prefers-contrast: more)');
  protected readonly moreControl = new FormControl(false, { nonNullable: true });
  protected readonly more = toSignal(this.moreControl.valueChanges, { initialValue: false });
  protected readonly statusText = computed(() => (this.more() ? MORE_STATUS : DEFAULT_STATUS));
  protected readonly codeTokens = highlightCss(CODE);
  constructor() {
    // The real preference sets the start value of the simulation switch.
    effect(() => {
      const real = this.realMore();
      untracked(() => this.moreControl.setValue(real));
    });
  }

  /** The status sentence is only visible, so a switch change by the user is announced once. */
  protected announceContrast(more: boolean): void {
    this.announcer.announce(more ? MORE_STATUS : DEFAULT_STATUS, { element: this.host.nativeElement });
  }
}
