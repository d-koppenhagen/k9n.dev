import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MermaidRender } from '../../directives/mermaid-render/mermaid-render';
import { ImageLightbox } from '../image-lightbox/image-lightbox';
import { MarkdownTabs } from '../markdown-tabs/markdown-tabs';
import { splitTabSegments } from './split-tab-segments';

@Component({
  selector: 'app-markdown-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './markdown-content.html',
  styleUrl: './markdown-content.css',
  imports: [MermaidRender, ImageLightbox, MarkdownTabs],
})
export class MarkdownContent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly content = input.required<string>();

  protected readonly segments = computed(() =>
    splitTabSegments(this.content()).map((segment) =>
      segment.type === 'html'
        ? { ...segment, trustedHtml: this.sanitizer.bypassSecurityTrustHtml(segment.html) }
        : segment,
    ),
  );
}
