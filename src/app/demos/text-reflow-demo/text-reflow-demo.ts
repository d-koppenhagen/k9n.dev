import { ChangeDetectionStrategy, Component, ElementRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';
/** Zoom in percent from which the fixed card cuts text off (approximation for the demo texts). */
const CUT_OFF_ZOOM = 110;
const CODE = `/* Don't: content is cut off when text grows */
.card { height: 120px; overflow: hidden; }
/* Do: the box grows with its content */
.card { min-block-size: 7.5rem; padding: 1em; }`;
/** Two cards at a simulated text zoom: a fixed height cuts the text off, a flexible one grows. */
@Component({
  selector: 'app-text-reflow-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './text-reflow-demo.html',
  styleUrl: './text-reflow-demo.css',
  host: { lang: 'en' },
})
export class TextReflowDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly cutOffStatus = 'The fixed-height card cuts off text. The flexible card shows everything.';
  protected readonly visibleStatus = 'At this zoom everything is still visible. Increase the zoom.';
  protected readonly zoomControl = new FormControl(100, { nonNullable: true });
  protected readonly zoom = toSignal(this.zoomControl.valueChanges, { initialValue: 100 });
  /** Zoom from 110 % on is where the fixed card cuts text off (approximation for the demo texts). */
  protected readonly fixedCutsOff = computed(() => this.zoom() >= CUT_OFF_ZOOM);
  protected readonly codeTokens = highlightCss(CODE);

  constructor() {
    // The slider announces its value itself. Only crossing the cut-off threshold needs a message.
    let cutsOff = this.fixedCutsOff();
    this.zoomControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((zoom) => {
      const next = zoom >= CUT_OFF_ZOOM;
      if (next === cutsOff) return;
      cutsOff = next;
      this.announcer.announce(next ? this.cutOffStatus : this.visibleStatus, { element: this.host.nativeElement });
    });
  }
}
