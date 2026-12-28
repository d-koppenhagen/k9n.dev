import { ChangeDetectionStrategy, Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { contrastRatio, formatRatio } from '../contrast-color-demo/contrast-utils';

/** Background of the preview panel. It keeps its own colors in both themes, so the ratios stay valid. */
const PANEL_BG = '#ffffff';
const MIN_UI_CONTRAST = 3;

interface Ring {
  id: 'weak' | 'default' | 'strong';
  label: string;
  ratio: string | null;
  passes: boolean | null;
}

function ring(id: Ring['id'], label: string, color: string | null): Ring {
  if (!color) return { id, label, ratio: null, passes: null };
  const ratio = contrastRatio(color, PANEL_BG);
  return { id, label, ratio: formatRatio(ratio), passes: ratio >= MIN_UI_CONTRAST };
}

/** Three real buttons with different focus indicators and the contrast of each ring (WCAG 1.4.11). */
@Component({
  selector: 'app-focus-ring-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './focus-ring-demo.html',
  styleUrl: './focus-ring-demo.css',
  host: { lang: 'en' },
})
export class FocusRingDemo {
  protected readonly rings: readonly Ring[] = [
    ring('weak', '1 px light grey', '#d1d5db'),
    ring('default', 'Browser default', null),
    ring('strong', '3 px dark with light halo', '#1a1a2e'),
  ];
  protected readonly showAllControl = new FormControl(false, { nonNullable: true });
  protected readonly showAll = toSignal(this.showAllControl.valueChanges, { initialValue: false });
}
