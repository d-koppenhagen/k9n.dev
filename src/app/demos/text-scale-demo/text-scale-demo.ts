import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';

const MIN = 80;
const MAX = 200;
const STEP = 10;
/** Root font size of the mockup in rem at 100 %. Corresponds to "16 px" on a real device. */
const BASE_ROOT_REM = 0.75;

/** Abstract device that shows what the `text-scale` meta tag changes: web content follows the OS font size or not. */
@Component({
  selector: 'app-text-scale-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './text-scale-demo.html',
  styleUrl: './text-scale-demo.css',
  host: { lang: 'en' },
})
export class TextScaleDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly min = MIN;
  protected readonly max = MAX;
  protected readonly scale = signal(100);
  protected readonly enabledControl = new FormControl(false, { nonNullable: true });
  protected readonly enabled = toSignal(this.enabledControl.valueChanges, { initialValue: false });

  protected readonly tabs = [
    'Trips',
    'Tickets',
    'Profile',
  ];

  /** Native elements always follow the OS. */
  protected readonly nativeRoot = computed(() => (BASE_ROOT_REM * this.scale()) / 100);
  /** Without the opt-in the web root stays at 100 %, whatever the OS says. */
  protected readonly effectiveRoot = computed(() => (BASE_ROOT_REM * (this.enabled() ? this.scale() : 100)) / 100);
  protected readonly effectiveScale = computed(() => (this.enabled() ? this.scale() : 100));
  protected readonly deviceLabel = computed(
    () => `Device preview: text at ${this.effectiveScale()} percent`,
  );

  protected change(delta: number): void {
    this.scale.update((value) => Math.min(MAX, Math.max(MIN, value + delta)));
    this.announceOutcome(this.enabled());
  }

  /** The device preview is only visual, so say what the user action resulted in. Replaces a live region on the value. */
  protected announceOutcome(enabled: boolean): void {
    const scale = this.scale();
    const message = enabled
      ? `Operating system font size ${scale} percent. Browser follows the OS: text ${scale} percent.`
      : `Operating system font size ${scale} percent. Browser ignores the OS: text stays at 100 percent.`;
    this.announcer.announce(message, { element: this.host.nativeElement });
  }

  protected smaller(): void {
    this.change(-STEP);
  }

  protected larger(): void {
    this.change(STEP);
  }
}
