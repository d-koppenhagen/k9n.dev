import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { KeywordLink, KeywordLinkOptions } from '../keyword-link/keyword-link';

@Component({
  selector: 'app-keywords',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KeywordLink],
  templateUrl: './keywords.html',
  styleUrl: './keywords.css',
})
export class Keywords {
  readonly keywords = input.required<readonly KeywordLinkOptions[]>();
  readonly ariaLabel = input<string>();
}
