import { ChangeDetectionStrategy, Component, afterNextRender, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { contrastRatio, formatRatio, mixWithBlack, pickBW } from '../contrast-color-demo/contrast-utils';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';

interface Preset {
  name: string;
  value: string;
}

interface SchemeCard {
  id: 'light' | 'dark';
  scheme: 'light' | 'dark';
  title: string;
  bg: string;
  fg: string;
  fgName: string;
  ratio: string;
  passesAa: boolean;
}

const AA_NORMAL_TEXT = 4.5;

/** Derives the dark variant of a brand color with `color-mix()`, pairs it with `light-dark()` and `contrast-color()`. */
@Component({
  selector: 'app-color-mix-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './color-mix-demo.html',
  styleUrl: './color-mix-demo.css',
  host: { lang: 'en' },
})
export class ColorMixDemo {
  protected readonly presets: readonly Preset[] = [
    { name: 'Red', value: '#ec0016' },
    { name: 'Orange', value: '#f08a00' },
    { name: 'Teal', value: '#00a5a8' },
    { name: 'Purple', value: '#7c6fce' },
  ];
  protected readonly brandControl = new FormControl('#ec0016', { nonNullable: true });
  protected readonly darkenControl = new FormControl(30, { nonNullable: true });
  protected readonly brand = toSignal(this.brandControl.valueChanges, { initialValue: this.brandControl.value });
  protected readonly darken = toSignal(this.darkenControl.valueChanges, { initialValue: this.darkenControl.value });

  // SSR-safe default: assume support until the browser says otherwise.
  private readonly supportsAll = signal(true);

  protected readonly cards = computed<SchemeCard[]>(() => {
    const brand = this.brand();
    const darkHex = mixWithBlack(brand, (100 - this.darken()) / 100);
    const mixCss = `color-mix(in oklab, ${brand} ${100 - this.darken()}%, black)`;
    const bg = this.supportsAll() ? `light-dark(${brand}, ${mixCss})` : null;
    return (['light', 'dark'] as const).map((scheme) => {
      const hex = scheme === 'light' ? brand : darkHex;
      const fgHex = pickBW(hex);
      const ratio = contrastRatio(hex, fgHex);
      return {
        id: scheme,
        scheme,
        title:
          scheme === 'light'
            ? '☀ Light'
            : '🌙 Dark (derived)',
        bg: bg ?? hex,
        fg: bg ? `contrast-color(${bg})` : fgHex,
        fgName: fgHex === '#ffffff' ? 'white' : 'black',
        ratio: formatRatio(ratio),
        passesAa: ratio >= AA_NORMAL_TEXT,
      };
    });
  });

  protected readonly codeTokens = computed(() =>
    highlightCss(
      `--dark: color-mix(\n  in oklab, ${this.brand()} ${100 - this.darken()}%, black\n);\nbackground: light-dark(${this.brand()}, var(--dark));\ncolor: contrast-color(<background>);`,
    ),
  );

  constructor() {
    afterNextRender(() => {
      if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return;
      this.supportsAll.set(
        CSS.supports('color', 'contrast-color(red)') &&
          CSS.supports('color', 'light-dark(red, blue)') &&
          CSS.supports('color', 'color-mix(in oklab, red 40%, black)'),
      );
    });
  }

  protected selectPreset(value: string): void {
    this.brandControl.setValue(value);
  }
}
