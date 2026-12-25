import { Directive, inject, input, TemplateRef } from '@angular/core';

/**
 * Marks an `<ng-template>` as the content of the tab with the matching value.
 *
 * ```html
 * <app-tab-group [tabs]="tabs" label="Example">
 *   <ng-template appTabPanel="first">Content</ng-template>
 * </app-tab-group>
 * ```
 */
@Directive({
  selector: 'ng-template[appTabPanel]',
})
export class TabPanelContent {
  /** Value of the tab this content belongs to. */
  readonly value = input.required<string>({ alias: 'appTabPanel' });

  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
