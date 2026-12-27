import { InjectionToken, Type } from '@angular/core';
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
  factory: () => ({ TabGroup: ContentTabGroup }),
});
