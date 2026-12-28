import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { CodeToken } from './code-token';

/** Syntax-highlighted code block of the demos. Renders tokens as text, no innerHTML. */
@Component({
  selector: 'app-demo-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-code.html',
  styleUrl: './demo-code.css',
  host: { lang: 'en' },
})
export class DemoCode {
  readonly tokens = input.required<readonly CodeToken[]>();
}
