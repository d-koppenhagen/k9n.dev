import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Params, RouterLink } from '@angular/router';

export interface KeywordLinkOptions {
  readonly text: string;
  readonly link: string | readonly unknown[];
  readonly queryParams?: Params;
  readonly ariaLabel?: string;
  readonly title?: string;
}

@Component({
  selector: 'app-keyword-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './keyword-link.html',
  styleUrl: './keyword-link.css',
})
export class KeywordLink {
  readonly text = input.required<string>();
  readonly link = input.required<string | readonly unknown[]>();
  readonly queryParams = input<Params>();
  readonly ariaLabel = input<string>();
  readonly title = input<string>();
}
