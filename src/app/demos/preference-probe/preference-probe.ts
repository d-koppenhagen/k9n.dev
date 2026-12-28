import { ChangeDetectionStrategy, Component } from '@angular/core';
import { mediaQuerySignal } from '../media-query/media-query';
/** Live view of the reader's own display preferences, read with `matchMedia`. */
@Component({
  selector: 'app-preference-probe',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preference-probe.html',
  styleUrl: './preference-probe.css',
  host: { lang: 'en' },
})
export class PreferenceProbe {
  protected readonly rows = [
    {
      query: '(prefers-reduced-motion: reduce)',
      label: 'Reduced motion',
      active: mediaQuerySignal('(prefers-reduced-motion: reduce)'),
    },
    {
      query: '(prefers-color-scheme: dark)',
      label: 'Dark colour scheme',
      active: mediaQuerySignal('(prefers-color-scheme: dark)'),
    },
    {
      query: '(prefers-contrast: more)',
      label: 'More contrast',
      active: mediaQuerySignal('(prefers-contrast: more)'),
    },
    {
      query: '(forced-colors: active)',
      label: 'Forced colours',
      active: mediaQuerySignal('(forced-colors: active)'),
    },
  ];
}
