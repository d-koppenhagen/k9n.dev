import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';
import { mediaQuerySignal } from '../media-query/media-query';
const CODE = `.box {
  /* default: no movement */
  animation: none;
}
@media (prefers-reduced-motion: no-preference) {
  .box {
    animation: slide 3s ease-in-out infinite alternate;
  }
}`;
const REDUCED_STATUS = 'Reduction active: the second lane does not move, it only fades softly in and out.';
const FULL_STATUS = 'No reduction: both lanes glide.';

/** Two lanes: one ignores prefers-reduced-motion, one respects it. Starts paused (WCAG 2.2.2). */
@Component({
  selector: 'app-reduced-motion-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './reduced-motion-demo.html',
  styleUrl: './reduced-motion-demo.css',
  host: { lang: 'en' },
})
export class ReducedMotionDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly realReduced = mediaQuerySignal('(prefers-reduced-motion: reduce)');
  protected readonly reducedControl = new FormControl(false, { nonNullable: true });
  protected readonly reduced = toSignal(this.reducedControl.valueChanges, { initialValue: false });
  protected readonly playing = signal(false);
  protected readonly statusText = computed(() => (this.reduced() ? REDUCED_STATUS : FULL_STATUS));
  protected readonly codeTokens = highlightCss(CODE);
  protected readonly toggleLabel = computed(() =>
    this.playing()
      ? 'Pause animation'
      : 'Start animation',
  );
  constructor() {
    // The real preference sets the start value of the simulation switch.
    effect(() => {
      const real = this.realReduced();
      untracked(() => this.reducedControl.setValue(real));
    });
  }
  /** The status sentence is only visible, so a switch change by the user is announced once. */
  protected announceMotion(reduced: boolean): void {
    this.announcer.announce(reduced ? REDUCED_STATUS : FULL_STATUS, { element: this.host.nativeElement });
  }

  protected toggleAnimation(): void {
    this.playing.update((value) => !value);
  }
}
