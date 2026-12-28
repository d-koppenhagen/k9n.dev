import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { contrastRatio, formatRatio } from '../contrast-color-demo/contrast-utils';

/** Background of the preview panel. It keeps its own colors in both themes, so the ratios stay valid. */
const PANEL_BG = '#ffffff';
const MIN_UI_CONTRAST = 3;
const STARS = [1, 2, 3, 4, 5];

interface Row {
  id: 'weak' | 'strong';
  filled: string;
  empty: string;
  filledRatio: string;
  emptyRatio: string;
  passes: boolean;
  /** Strong row also differs by shape (filled vs. outline star), not only by color. */
  shapeDiffers: boolean;
}

function row(id: Row['id'], filled: string, empty: string, shapeDiffers: boolean): Row {
  const filledRatio = contrastRatio(filled, PANEL_BG);
  const emptyRatio = contrastRatio(empty, PANEL_BG);
  return {
    id,
    filled,
    empty,
    filledRatio: formatRatio(filledRatio),
    emptyRatio: formatRatio(emptyRatio),
    passes: Math.min(filledRatio, emptyRatio) >= MIN_UI_CONTRAST,
    shapeDiffers,
  };
}

/** Star rating in two versions: pale colors only versus strong colors plus shape (WCAG 1.4.1 and 1.4.11). */
@Component({
  selector: 'app-star-rating-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './star-rating-demo.html',
  styleUrl: './star-rating-demo.css',
  host: { lang: 'en' },
})
export class StarRatingDemo {
  protected readonly stars = STARS;
  protected readonly rows: readonly Row[] = [
    row('weak', '#fde68a', '#e5e7eb', false),
    row('strong', '#b45309', '#6b7280', true),
  ];
  protected readonly ratingControl = new FormControl(3, { nonNullable: true });
  protected readonly rating = toSignal(this.ratingControl.valueChanges, { initialValue: this.ratingControl.value });
  protected readonly ratingText = computed(
    () => `${this.rating()} of 5 stars`,
  );
}
