import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import type { ContentNode } from '../../models/content-node.model';

type FeatureStatus = 'experimental' | 'progress' | 'baseline';

let nextId = 0;

/**
 * Callout for web platform features that are not yet widely available.
 * The body is the Markdown children of the MDX tag. It is rendered like ContentRenderer does
 * (same trust model: HTML comes from the build), without importing it (import cycle with the registry).
 */
@Component({
  selector: 'app-future-feature',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './future-feature.html',
  styleUrl: './future-feature.css',
  host: { lang: 'en' },
})
export class FutureFeature {
  private readonly sanitizer = inject(DomSanitizer);

  readonly title = input('');
  readonly status = input<FeatureStatus>('experimental');
  readonly badge = input('');
  readonly href = input('');
  readonly linkLabel = input('');
  readonly children = input<ContentNode[]>([]);
  protected readonly titleId = `future-feature-title-${nextId++}`;

  private readonly statusLabels: Record<FeatureStatus, string> = {
    experimental: 'Experimental',
    progress: 'In progress',
    baseline: 'Baseline',
  };
  private readonly defaultLinkLabel = 'Learn more';

  protected readonly badgeText = computed(() => this.badge() || this.statusLabels[this.status()]);
  protected readonly linkText = computed(() => this.linkLabel() || this.defaultLinkLabel);
  protected readonly icon = computed(() => (this.status() === 'baseline' ? '✅' : '🧪'));
  protected readonly body = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      this.children()
        .map((node) => (node.type === 'html' ? node.html : ''))
        .join(''),
    ),
  );
}
