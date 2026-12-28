import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Announcer } from '../../services/announcer/announcer';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';
import { contrastRatio, formatRatio, pickBW } from './contrast-utils';

interface Preset {
  name: string;
  value: string;
}

interface Card {
  id: 'fixed' | 'auto';
  title: string;
  fg: string;
  fgName: string;
  ratio: string;
  passesAa: boolean;
  code: ReturnType<typeof highlightCss>;
}

const AA_NORMAL_TEXT = 4.5;

/** Live demo for `contrast-color()`: fixed white text versus an automatically chosen text color. */
@Component({
  selector: 'app-contrast-color-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './contrast-color-demo.html',
  styleUrl: './contrast-color-demo.css',
  host: { lang: 'en' },
})
export class ContrastColorDemo {
  private readonly announcer = inject(Announcer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly presets: readonly Preset[] = [
    { name: 'Red', value: '#ec0016' },
    { name: 'Yellow', value: '#ffd800' },
    { name: 'Mid gray', value: '#808080' },
    { name: 'Dark blue', value: '#0b2447' },
  ];
  protected readonly colorControl = new FormControl('#ffd800', { nonNullable: true });
  protected readonly hex = toSignal(this.colorControl.valueChanges, { initialValue: this.colorControl.value });

  // SSR-safe default: assume support until the browser says otherwise.
  private readonly supportsContrastColor = signal(true);

  protected readonly cards = computed<Card[]>(() => {
    const hex = this.hex();
    const autoHex = pickBW(hex);
    // Native contrast-color() where supported, otherwise the JS-computed color (same WCAG 2 algorithm).
    const autoFg = this.supportsContrastColor() ? `contrast-color(${hex})` : autoHex;
    const fixedRatio = contrastRatio(hex, '#ffffff');
    const autoRatio = contrastRatio(hex, autoHex);
    return [
      {
        id: 'fixed',
        title: 'Fixed text colour',
        fg: '#ffffff',
        fgName: 'white (fixed)',
        ratio: formatRatio(fixedRatio),
        passesAa: fixedRatio >= AA_NORMAL_TEXT,
        code: highlightCss(`background: ${hex};\ncolor: white;`),
      },
      {
        id: 'auto',
        title: 'contrast-color()',
        fg: autoFg,
        fgName: autoHex === '#ffffff' ? 'white' : 'black',
        ratio: formatRatio(autoRatio),
        passesAa: autoRatio >= AA_NORMAL_TEXT,
        code: highlightCss(`background: ${hex};\ncolor: contrast-color(${hex});`),
      },
    ];
  });

  /** Pass/fail state of the last announcement, so only a change is announced. */
  private announcedOutcome = '';

  constructor() {
    this.announcedOutcome = this.outcome();
    this.colorControl.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.announceOutcomeChange());
    afterNextRender(() => {
      if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return;
      this.supportsContrastColor.set(CSS.supports('color', 'contrast-color(red)'));
    });
  }

  private outcome(): string {
    return this.cards().map((card) => card.passesAa).join();
  }

  /** The colour picker fires continuously, so announce only when a card flips between passing and failing AA. */
  private announceOutcomeChange(): void {
    const outcome = this.outcome();
    if (outcome === this.announcedOutcome) return;
    this.announcedOutcome = outcome;
    const message = this.cards()
      .map((card) => `${card.title} with ${card.fgName} text: ${card.ratio} to 1, ${card.passesAa ? 'passes' : 'below'} AA.`)
      .join(' ');
    this.announcer.announce(message, { element: this.host.nativeElement });
  }

  protected selectPreset(value: string): void {
    this.colorControl.setValue(value);
  }
}
