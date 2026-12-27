/**
 * MDX to node tree renderer for the build-time content processing.
 *
 * `unified` + `remark-mdx` + `remark-gfm` parse the document for structure and
 * validation only. Markdown slices (between components, inside `<Tab>`) are cut
 * from the source by node offsets and rendered by the existing marked pipeline,
 * so highlighting, mermaid, heading ids, TOC and gfm behave exactly like `.md`.
 *
 * Result: a list of HTML nodes and whitelisted component nodes
 * (see `mdx-components.ts`), a flattened HTML fallback and the TOC headings.
 * MDX is strict: anything unsupported throws an `MdxError` (`file:line:col message`).
 */
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type { ComponentNode, ContentNode } from '../src/app/models/content-node.model';
import { MDX_COMPONENTS, type ComponentSpec, type PropValue } from './mdx-components';
import { createMarkdownRenderer, type Heading, type MarkdownRenderer } from './markdown';

export interface MdxOptions {
  slug?: string;
  imageBasePath?: string;
  /** File path used in error messages. */
  file: string;
  /** Number of lines in front of `source` (e.g. frontmatter), added to reported line numbers. */
  lineOffset?: number;
}

export interface MdxResult {
  nodes: ContentNode[];
  content: string;
  headings: Heading[];
}

export class MdxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MdxError';
  }
}

interface Point {
  line: number;
  column: number;
  offset: number;
}

interface MdNode {
  type: string;
  name?: string | null;
  value?: string;
  attributes?: MdAttribute[];
  children?: MdNode[];
  position?: { start: Point; end: Point };
  data?: { estree?: { body: EstreeStatement[] } };
}

interface MdAttribute {
  type: string;
  name?: string;
  value?: string | { type: string; value: string } | null;
}

interface EstreeStatement {
  type: string;
  specifiers?: { type: string; local: { name: string }; imported?: { name?: string } }[];
}

const allowedNames = (): string => Object.keys(MDX_COMPONENTS).join(', ');
const isComponentName = (name: string | null | undefined): name is string => !!name && /^[A-Z]/.test(name);

export async function renderMdx(source: string, options: MdxOptions): Promise<MdxResult> {
  const { slug, imageBasePath = 'images/blog', file, lineOffset = 0 } = options;

  const fail = (message: string, point?: Point): never => {
    const where = point ? `${file}:${point.line + lineOffset}:${point.column}` : file;
    throw new MdxError(`${where} ${message}`);
  };

  let root: MdNode;
  try {
    root = unified().use(remarkParse).use(remarkMdx).use(remarkGfm).parse(source) as unknown as MdNode;
  } catch (error) {
    const err = error as { reason?: string; message?: string; line?: number | null; column?: number | null; place?: { line?: number; column?: number; start?: { line: number; column: number } } };
    const place = err.place?.start ?? err.place;
    let reason = err.reason ?? err.message ?? 'Invalid MDX';
    // Some errors carry the position only as a trailer like "(2:1-2:16)"; the prefix replaces it.
    const trailer = /\s*\((\d+):(\d+)(?:-\d+:\d+)?\)$/.exec(reason);
    reason = trailer ? reason.slice(0, trailer.index) : reason;
    const line = err.line ?? place?.line ?? (trailer ? Number(trailer[1]) : undefined);
    const column = err.column ?? place?.column ?? (trailer ? Number(trailer[2]) : 1);
    return fail(reason, line ? { line, column, offset: 0 } : undefined);
  }

  const renderer = await createMarkdownRenderer({ slug, imageBasePath, globalSlugs: true });
  const nodes: ContentNode[] = [];

  const sliceOf = (items: MdNode[]): string => {
    const first = items[0].position;
    const last = items[items.length - 1].position;
    return source.slice(first?.start.offset, last?.end.offset);
  };

  /** Rejects MDX features that stay unsupported inside Markdown slices. */
  const validateMarkdownNode = (node: MdNode): void => {
    if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
      fail('Expressions in {braces} are not supported. Escape a literal brace as \\{.', node.position?.start);
    }
    if (node.type === 'mdxjsEsm') {
      fail('import/export are only allowed at the top level of the document.', node.position?.start);
    }
    if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && (node.name === null || isComponentName(node.name))) {
      fail(
        node.name === null
          ? 'JSX fragments are not supported.'
          : `Component <${node.name}> is not allowed here (inline or nested components are not supported).`,
        node.position?.start,
      );
    }
    if (
      (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
      (node.attributes ?? []).some((attribute) => attribute.type !== 'mdxJsxAttribute' || (attribute.value !== null && attribute.value !== undefined && typeof attribute.value !== 'string'))
    ) {
      fail(`<${node.name}> attributes must be plain strings (expressions and spread attributes are not supported).`, node.position?.start);
    }
    node.children?.forEach(validateMarkdownNode);
  };

  const renderSlice = async (items: MdNode[]): Promise<ContentNode[]> => {
    if (items.length === 0) return [];
    items.forEach(validateMarkdownNode);
    const html = await renderer.render(sliceOf(items));
    return html.trim() === '' ? [] : [{ type: 'html', html }];
  };

  const readProps = (node: MdNode, name: string, spec: ComponentSpec): Record<string, PropValue> => {
    const props: Record<string, PropValue> = {};
    for (const attribute of node.attributes ?? []) {
      if (attribute.type !== 'mdxJsxAttribute' || !attribute.name) {
        fail(`<${name}> props must be literals (spread attributes are not supported).`, node.position?.start);
      }
      const prop = attribute.name as string;
      const expected = spec.props[prop];
      if (!Object.hasOwn(spec.props, prop)) {
        fail(`<${name}> has no prop "${prop}". Allowed: ${Object.keys(spec.props).join(', ') || 'none'}.`, node.position?.start);
      }
      let value: PropValue;
      const raw = attribute.value;
      if (raw === null || raw === undefined) {
        value = true;
      } else if (typeof raw === 'string') {
        value = raw;
      } else {
        try {
          const parsed: unknown = JSON.parse(raw.value.trim());
          if (typeof parsed !== 'string' && typeof parsed !== 'number' && typeof parsed !== 'boolean') throw new Error();
          value = parsed;
        } catch {
          return fail(`<${name}> props must be literals ({true}, {false}, {3} or {"text"}): "${prop}={${raw.value}}".`, node.position?.start);
        }
      }
      if (typeof value !== expected) {
        fail(`<${name}> prop "${prop}" must be a ${expected}.`, node.position?.start);
      }
      props[prop] = value;
    }
    for (const required of spec.required ?? []) {
      const value = props[required];
      if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
        fail(`<${name}> requires a non-empty "${required}" prop.`, node.position?.start);
      }
    }
    return props;
  };

  const buildComponent = async (
    node: MdNode,
    parent: { name: string; props: Record<string, PropValue> } | undefined,
    index: number,
  ): Promise<ComponentNode> => {
    const name = node.name as string;
    if (!Object.hasOwn(MDX_COMPONENTS, name)) {
      return fail(`Unknown component <${name}>. Allowed: ${allowedNames()}.`, node.position?.start);
    }
    const spec = MDX_COMPONENTS[name];
    if (spec.parent && parent?.name !== spec.parent) {
      fail(`<${name}> must be placed directly inside <${spec.parent}>.`, node.position?.start);
    }
    const userProps = readProps(node, name, spec);
    const props = spec.resolveProps
      ? spec.resolveProps(userProps, { allocateId: (label, depth) => renderer.allocateId(label, depth), parentProps: parent?.props, index })
      : userProps;

    const childNodes = node.children ?? [];
    const children: ContentNode[] = [];
    if (spec.children === 'none') {
      if (childNodes.length > 0) fail(`<${name}> must not have children.`, childNodes[0].position?.start);
    } else if (spec.children === 'markdown') {
      children.push(...(await renderSlice(childNodes)));
    } else {
      let position = 0;
      for (const child of childNodes) {
        if (child.type !== 'mdxJsxFlowElement' || !child.name || !spec.children.includes(child.name)) {
          fail(`<${name}> may only contain ${spec.children.map((c) => `<${c}>`).join(', ')}.`, child.position?.start);
        }
        children.push(await buildComponent(child, { name, props: userProps }, position++));
      }
    }
    return { type: 'component', component: name, props, children };
  };

  const validateImports = (node: MdNode): void => {
    const body = node.data?.estree?.body ?? [];
    for (const statement of body) {
      if (statement.type !== 'ImportDeclaration') {
        fail('export is not supported in MDX content.', node.position?.start);
      }
      for (const specifier of statement.specifiers ?? []) {
        const imported = specifier.type === 'ImportSpecifier' ? (specifier.imported?.name ?? specifier.local.name) : specifier.local.name;
        if (specifier.type === 'ImportNamespaceSpecifier' || !Object.hasOwn(MDX_COMPONENTS, imported)) {
          fail(`Cannot import "${imported}". Allowed components: ${allowedNames()}.`, node.position?.start);
        }
      }
    }
  };

  let slice: MdNode[] = [];
  const flush = async (): Promise<void> => {
    nodes.push(...(await renderSlice(slice)));
    slice = [];
  };

  for (const child of root.children ?? []) {
    if (child.type === 'mdxjsEsm') {
      await flush();
      validateImports(child);
    } else if (child.type === 'mdxJsxFlowElement' && isComponentName(child.name)) {
      await flush();
      nodes.push(await buildComponent(child, undefined, 0));
    } else {
      slice.push(child);
    }
  }
  await flush();

  return { nodes, content: flatten(nodes), headings: renderer.headings() };
}

/** Flattened HTML fallback: tabs become consecutive `<h4>Label</h4>` sections. */
function flatten(nodes: ContentNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'html') return node.html;
      if (node.component === 'Tab') return `<h4>${escapeText(String(node.props['label']))}</h4>\n${flatten(node.children)}`;
      return flatten(node.children);
    })
    .join('');
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export type { MarkdownRenderer };
