import { ChangeDetectionStrategy, Component, computed, inject, input, isDevMode, reflectComponentType, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import type { ContentNode } from '../../models/content-node.model';
import { CONTENT_COMPONENTS } from './content-registry';

type RenderItem =
  | { kind: 'html'; trustedHtml: SafeHtml }
  | { kind: 'component'; type: Type<unknown>; inputs: Record<string, unknown> };

/** Renders a node tree: HTML pieces via innerHTML, components via the `CONTENT_COMPONENTS` registry. */
@Component({
  selector: 'app-content-renderer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
  templateUrl: './content-renderer.html',
})
export class ContentRenderer {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly registry = inject(CONTENT_COMPONENTS);
  readonly nodes = input.required<ContentNode[]>();
  protected readonly items = computed<RenderItem[]>(() => {
    const items: RenderItem[] = [];
    for (const node of this.nodes()) {
      if (node.type === 'html') {
        items.push({ kind: 'html', trustedHtml: this.sanitizer.bypassSecurityTrustHtml(node.html) });
      } else if (Object.hasOwn(this.registry, node.component)) {
        items.push({
          kind: 'component',
          type: this.registry[node.component],
          inputs: this.inputsFor(this.registry[node.component], node.props, node.children),
        });
      } else if (isDevMode()) {
        console.warn(`Unknown content component "${node.component}" is not rendered.`);
      }
    }
    return items;
  });

  /** Components without a `children` input (e.g. the demos) must not receive one. */
  private inputsFor(type: Type<unknown>, props: Record<string, unknown>, children: ContentNode[]): Record<string, unknown> {
    const takesChildren = reflectComponentType(type)?.inputs.some((input) => input.propName === 'children');
    return takesChildren ? { ...props, children } : { ...props };
  }
}
