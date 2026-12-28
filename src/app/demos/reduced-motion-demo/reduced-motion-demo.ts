import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { mediaQuerySignal } from '../media-query/media-query';
const CODE = `@keyframes slide {
  from { inset-inline-start: 0; }
  to   { inset-inline-start: calc(100% - 3.5rem); }
}
@keyframes pulse {
  from { opacity: 1; }
  to   { opacity: 0.3; }
}
.box {
  animation: slide 3s ease-in-out infinite alternate;
}
@media (prefers-reduced-motion: reduce) {
  .box {
    /* no travelling: the box stays in place and only pulses gently */
    animation: pulse 2s ease-in-out infinite alternate;
  }
}`;
const REDUCED_STATUS = 'Reduction active: the second lane no longer travels, it stays in place and only pulses gently. Reduced motion does not have to mean no motion at all.';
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
  protected readonly code = CODE;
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
