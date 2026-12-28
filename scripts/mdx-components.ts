/**
 * Build-time whitelist of components usable in `.mdx` content.
 *
 * Adding a component = one entry here + one entry in
 * src/app/components/content-renderer/content-registry.ts.
 * (The build side cannot import Angular classes, hence two registries.)
 */

export type PropType = 'string' | 'boolean' | 'number';
export type PropValue = string | number | boolean;

export interface ResolveContext {
  /** Allocates a unique slug id, shared with heading ids. */
  allocateId(label: string, depth: number): string;
  /** Props of the parent component (if any). */
  parentProps?: Record<string, PropValue>;
  /** Zero-based position among the siblings of the same parent. */
  index: number;
}

export interface ComponentSpec {
  props: Record<string, PropType>;
  required?: string[];
  /** 'markdown': body is rendered as Markdown; string[]: only these components; 'none': no children. */
  children: 'markdown' | string[] | 'none';
  /** Component that must contain this one. */
  parent?: string;
  /** Adds derived props (e.g. ids). */
  resolveProps?(props: Record<string, PropValue>, ctx: ResolveContext): Record<string, PropValue>;
}

export const MDX_COMPONENTS: Record<string, ComponentSpec> = {
  TabGroup: {
    props: { toc: 'boolean' },
    children: ['Tab'],
  },
  ColorSchemeDemo: { props: {}, children: 'none' },
  ContrastColorDemo: { props: {}, children: 'none' },
  ColorMixDemo: { props: {}, children: 'none' },
  FocusRingDemo: { props: {}, children: 'none' },
  StarRatingDemo: { props: {}, children: 'none' },
  TextScaleDemo: { props: {}, children: 'none' },
  PreferenceProbe: { props: {}, children: 'none' },
  ReducedMotionDemo: { props: {}, children: 'none' },
  ContrastPreferenceDemo: { props: {}, children: 'none' },
  ForcedColorsDemo: { props: {}, children: 'none' },
  TextReflowDemo: { props: {}, children: 'none' },
  FutureFeature: {
    props: { title: 'string', status: 'string', badge: 'string', href: 'string', linkLabel: 'string' },
    required: ['title'],
    children: 'markdown',
  },
  Tab: {
    props: { label: 'string' },
    required: ['label'],
    parent: 'TabGroup',
    children: 'markdown',
    resolveProps(props, ctx) {
      const label = String(props['label'] ?? '').trim() || `Tab ${ctx.index + 1}`;
      return { ...props, id: ctx.allocateId(label, ctx.parentProps?.['toc'] ? 3 : 6) };
    },
  },
};
