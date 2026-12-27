import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ContentNode } from '../../models/content-node.model';
import { MermaidRender } from '../../directives/mermaid-render/mermaid-render';
import { ContentRenderer } from '../content-renderer/content-renderer';
import { ImageLightbox } from '../image-lightbox/image-lightbox';
import { segmentsToNodes } from './segments-to-nodes';
import { splitTabSegments } from './split-tab-segments';
@Component({
  selector: 'app-markdown-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './markdown-content.html',
  styleUrl: './markdown-content.css',
  imports: [MermaidRender, ImageLightbox, ContentRenderer],
})
export class MarkdownContent {
  /** Rendered HTML (legacy `.md` content, or the flattened fallback of `.mdx`). Ignored when `nodes` is set. */
  readonly content = input.required<string>();
  /** Node tree of `.mdx` content. */
  readonly nodes = input<ContentNode[]>();
  protected readonly renderedNodes = computed(() => this.nodes() ?? segmentsToNodes(splitTabSegments(this.content())));
}
