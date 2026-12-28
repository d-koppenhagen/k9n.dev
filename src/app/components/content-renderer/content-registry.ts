import { InjectionToken, Type } from '@angular/core';
import { ColorMixDemo } from '../../demos/color-mix-demo/color-mix-demo';
import { ColorSchemeDemo } from '../../demos/color-scheme-demo/color-scheme-demo';
import { ContrastPreferenceDemo } from '../../demos/contrast-preference-demo/contrast-preference-demo';
import { ContrastColorDemo } from '../../demos/contrast-color-demo/contrast-color-demo';
import { FocusRingDemo } from '../../demos/focus-ring-demo/focus-ring-demo';
import { ForcedColorsDemo } from '../../demos/forced-colors-demo/forced-colors-demo';
import { FutureFeature } from '../../demos/future-feature/future-feature';
import { PreferenceProbe } from '../../demos/preference-probe/preference-probe';
import { ReducedMotionDemo } from '../../demos/reduced-motion-demo/reduced-motion-demo';
import { StarRatingDemo } from '../../demos/star-rating-demo/star-rating-demo';
import { TextReflowDemo } from '../../demos/text-reflow-demo/text-reflow-demo';
import { TextScaleDemo } from '../../demos/text-scale-demo/text-scale-demo';
import { ContentTabGroup } from '../content-tab-group/content-tab-group';

/**
 * Whitelist of Angular components that MDX content may use. Only names in this map render.
 *
 * Adding a component:
 * 1. Create the Angular component with an input per prop, plus `children = input.required<ContentNode[]>()` if it takes children.
 * 2. Add it to the map below (the key is the name used in MDX).
 * 3. Add a build-time entry in scripts/mdx-components.ts (props, children, parent).
 * 4. Add a spec and document it in CONTRIBUTING.md.
 */
export const CONTENT_COMPONENTS = new InjectionToken<Readonly<Record<string, Type<unknown>>>>('CONTENT_COMPONENTS', {
  providedIn: 'root',
  factory: () => ({ TabGroup: ContentTabGroup, ColorSchemeDemo, ContrastColorDemo, ColorMixDemo, FocusRingDemo, StarRatingDemo, TextScaleDemo, PreferenceProbe, ReducedMotionDemo, ContrastPreferenceDemo, ForcedColorsDemo, TextReflowDemo, FutureFeature }),
});
