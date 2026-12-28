import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DemoCode } from '../demo-code/demo-code';
import { highlightCss } from '../demo-code/highlight-css';

type Scheme = 'light' | 'dark' | 'system';

const SCHEME_VALUES: Record<Scheme, string> = { light: 'light', dark: 'dark', system: 'light dark' };

/** Shows how `color-scheme` and `light-dark()` switch colors and native controls together. */
@Component({
  selector: 'app-color-scheme-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DemoCode],
  templateUrl: './color-scheme-demo.html',
  styleUrl: './color-scheme-demo.css',
  host: { lang: 'en' },
})
export class ColorSchemeDemo {
  protected readonly options: readonly { value: Scheme; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'System' },
  ];
  protected readonly schemeControl = new FormControl<Scheme>('system', { nonNullable: true });
  private readonly scheme = toSignal(this.schemeControl.valueChanges, { initialValue: this.schemeControl.value });
  protected readonly colorScheme = computed(() => SCHEME_VALUES[this.scheme()]);
  protected readonly codeTokens = computed(() =>
    highlightCss(
      `.panel {\n  color-scheme: ${this.colorScheme()};\n  background: light-dark(#ffffff, #1a1a2e);\n  color: light-dark(#1a1a2e, #f0eef5);\n}`,
    ),
  );
}
