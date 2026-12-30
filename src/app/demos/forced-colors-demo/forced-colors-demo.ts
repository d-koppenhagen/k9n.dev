import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { mediaQuerySignal } from '../media-query/media-query';
const CODE = `@media (forced-colors: active) {
  .button {
    /* backgrounds are replaced, so the border must carry the shape */
    border: 2px solid ButtonText;
  }
  .swatch {
    forced-color-adjust: none; /* keep real colors, use sparingly */
  }
}`;
const FORCED_STATUS = 'Forced colors: "Background only" loses its shape, "With border" stays recognisable, the default swatch disappears and only the opted-out swatch keeps its color.';
const NORMAL_STATUS = 'Normal colors: all four samples look as authored.';

/** Approximation of Windows High Contrast: system colors replace author colors and backgrounds vanish. */
@Component({
  selector: 'app-forced-colors-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './forced-colors-demo.html',
  styleUrl: './forced-colors-demo.css',
  host: { lang: 'en' },
})
export class ForcedColorsDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly realForced = mediaQuerySignal('(forced-colors: active)');
  protected readonly forcedControl = new FormControl(false, { nonNullable: true });
  protected readonly forced = toSignal(this.forcedControl.valueChanges, { initialValue: false });
  protected readonly statusText = computed(() => (this.forced() ? FORCED_STATUS : NORMAL_STATUS));
  protected readonly code = CODE;
  constructor() {
    // The real preference sets the start value of the simulation switch.
    effect(() => {
      const real = this.realForced();
      untracked(() => this.forcedControl.setValue(real));
    });
  }

  /** The status sentence is only visible, so a switch change by the user is announced once. */
  protected announceForcedColors(forced: boolean): void {
    this.announcer.announce(forced ? FORCED_STATUS : NORMAL_STATUS, { element: this.host.nativeElement });
  }
}
