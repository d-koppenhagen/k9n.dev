/**
 * Content build script entry point.
 *
 * Processes markdown files from src/content/{blog,talks,projects,pages}/
 * and generates typed TypeScript manifests in src/app/content/*.generated.ts.
 *
 * Run via: npx tsx scripts/build-content.ts
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  createDuplicateTracker,
  isDuplicateSlug,
  parseBlogPost,
  parseProject,
  parseTalk,
} from './frontmatter';
import { disposeHighlighter, renderMarkdown, type Heading } from './markdown';
import { renderMdx } from './mdx';

import type { ContentNode } from '../src/app/models/content-node.model';
import type { BlogPost, Project, Talk } from '../src/app/models/content.model';

const ROOT_DIR = resolve(import.meta.dirname, '..');
const CONTENT_DIR = join(ROOT_DIR, 'src', 'content');
const OUTPUT_DIR = join(ROOT_DIR, 'src', 'app', 'content');

/**
 * Scans a directory for markdown content files.
 * Supports two structures:
 * - Flat: dir/post-slug.md or dir/post-slug.mdx
 * - Folder-based: dir/post-slug/README.md or README.mdx (README.md wins if both exist)
 * Returns full paths to the markdown files.
 */
function scanMarkdownFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    console.log(`[build-content] Directory not found: ${dir} — producing empty manifest.`);
    return [];
  }

  const results: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx'))) {
      // Flat structure: dir/post-slug.md(x)
      results.push(join(dir, entry.name));
    } else if (entry.isDirectory()) {
      // Folder-based structure: dir/post-slug/README.md(x)
      const readmePath = join(dir, entry.name, 'README.md');
      const readmeMdxPath = join(dir, entry.name, 'README.mdx');
      if (existsSync(readmePath)) {
        if (existsSync(readmeMdxPath)) {
          console.warn(`[build-content] Both README.md and README.mdx in ${join(dir, entry.name)} — using README.md.`);
        }
        results.push(readmePath);
      } else if (existsSync(readmeMdxPath)) {
        results.push(readmeMdxPath);
      }
    }
  }

  return results;
}

/**
 * Renders a content body: `.mdx` files via the MDX node tree renderer, everything
 * else via the Markdown renderer (no `nodes`, so `.md` output stays unchanged).
 * An `MdxError` is not caught on purpose: the build must fail loudly.
 */
async function renderContent(
  filePath: string,
  body: string,
  slug: string,
  imageBasePath?: string,
): Promise<{ html: string; headings: Heading[]; nodes?: ContentNode[] }> {
  if (!filePath.endsWith('.mdx')) {
    const { html, headings } = await renderMarkdown(body, slug, imageBasePath);
    return { html, headings };
  }
  const raw = readFileSync(filePath, 'utf-8');
  const bodyStart = raw.endsWith(body) ? raw.length - body.length : 0;
  const lineOffset = raw.slice(0, bodyStart).split('\n').length - 1;
  const { content, nodes, headings } = await renderMdx(body, { slug, imageBasePath, file: filePath, lineOffset });
  return { html: content, headings, nodes };
}

/**
 * Logs a warning for each draft so it is visible that unlisted content is part of the build.
 */
function warnIfDraft(item: { slug: string; draft: boolean }, type: string, filePath: string): void {
  if (item.draft) {
    console.warn(`[build-content] DRAFT ${type} "${item.slug}" is built (direct link only, noindex, not listed): ${filePath}`);
  }
}
/**
 * Processes all blog posts: parse frontmatter, render markdown. Drafts are kept
 * (built, reachable by direct link) and returned alongside, flagged `draft: true`.
 */
async function processBlogPosts(): Promise<BlogPost[]> {
  const dir = join(CONTENT_DIR, 'blog');
  const files = scanMarkdownFiles(dir);
  const tracker = createDuplicateTracker();
  const posts: BlogPost[] = [];

  for (const filePath of files) {
    const post = parseBlogPost(filePath);
    if (!post) continue;


    // Check for duplicate slugs
    if (isDuplicateSlug(tracker, post.slug, filePath)) continue;
    warnIfDraft(post, 'blog post', filePath);

    // Render markdown content (pass slug for relative image path resolution)
    const { html, headings, nodes } = await renderContent(filePath, post.content, post.slug);
    post.content = html;
    post.headings = headings;
    if (nodes) post.nodes = nodes;

    posts.push(post);
  }

  // Sort by created date descending (newest first)
  posts.sort((a, b) => b.created.localeCompare(a.created));

  return posts;
}

/**
 * Processes all talks: parse frontmatter, render markdown. Drafts are kept
 * (built, reachable by direct link) and returned alongside, flagged `draft: true`.
 */
async function processTalks(): Promise<Talk[]> {
  const dir = join(CONTENT_DIR, 'talks');
  const files = scanMarkdownFiles(dir);
  const tracker = createDuplicateTracker();
  const talks: Talk[] = [];

  for (const filePath of files) {
    const talk = parseTalk(filePath);
    if (!talk) continue;


    // Check for duplicate slugs
    if (isDuplicateSlug(tracker, talk.slug, filePath)) continue;
    warnIfDraft(talk, 'talk', filePath);

    // Render markdown content (pass slug for relative image path resolution)
    const { html, nodes } = await renderContent(filePath, talk.content, talk.slug, 'images/talks');
    talk.content = html;
    if (nodes) talk.nodes = nodes;

    talks.push(talk);
  }

  // Sort by date descending (newest first)
  talks.sort((a, b) => b.date.localeCompare(a.date));

  return talks;
}

/**
 * Processes all projects: parse frontmatter, render markdown. Drafts are kept
 * (built, reachable by direct link) and returned alongside, flagged `draft: true`.
 */
async function processProjects(): Promise<Project[]> {
  const dir = join(CONTENT_DIR, 'projects');
  const files = scanMarkdownFiles(dir);
  const tracker = createDuplicateTracker();
  const projects: Project[] = [];

  for (const filePath of files) {
    const project = parseProject(filePath);
    if (!project) continue;


    // Check for duplicate slugs
    if (isDuplicateSlug(tracker, project.slug, filePath)) continue;
    warnIfDraft(project, 'project', filePath);

    // Render markdown content (pass slug for relative image path resolution)
    const { html, nodes } = await renderContent(filePath, project.content, project.slug, 'images/projects');
    project.content = html;
    if (nodes) project.nodes = nodes;

    projects.push(project);
  }

  // Sort by created date descending (newest first)
  projects.sort((a, b) => b.created.localeCompare(a.created));

  return projects;
}

/**
 * Writes a generated TypeScript file with the given content array.
 */
function writeGeneratedFile(
  filename: string,
  typeName: string,
  variableName: string,
  items: unknown[],
): void {
  const importPath = typeName === 'BlogPost' || typeName === 'Talk' || typeName === 'Project'
    ? `'../models/content.model'`
    : `'../models/content.model'`;

  const serialize = (list: unknown[]): string => list
    .map((item) => `  ${JSON.stringify(item)}`)
    .join(',\n');
  const listed = items.filter((item) => !(item as { draft: boolean }).draft);
  const drafts = items.filter((item) => (item as { draft: boolean }).draft);

  const content = `// Auto-generated by build-content script. Do not edit manually.
import type { ${typeName} } from ${importPath};

// Listed items only: safe default for lists, sitemap, llms.txt, sync scripts.
export const ${variableName}: ${typeName}[] = [
${serialize(listed)}${listed.length > 0 ? ',' : ''}
];
// Drafts: built and reachable by direct link only (noindex, never listed).
export const DRAFT_${variableName}: ${typeName}[] = [
${serialize(drafts)}${drafts.length > 0 ? ',' : ''}
];
`;

  const filePath = join(OUTPUT_DIR, filename);
  writeFileSync(filePath, content, 'utf-8');
}

async function buildContent(): Promise<void> {
  console.log('Content build starting...');

  // Ensure output directory exists
  if (!existsSync(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Process content types sequentially to avoid race conditions
  // in marked-gfm-heading-id's global heading state
  const blogPosts = await processBlogPosts();
  const talks = await processTalks();
  const projects = await processProjects();

  // Write generated TypeScript files
  writeGeneratedFile('blog-posts.generated.ts', 'BlogPost', 'BLOG_POSTS', blogPosts);
  writeGeneratedFile('talks.generated.ts', 'Talk', 'TALKS', talks);
  writeGeneratedFile('projects.generated.ts', 'Project', 'PROJECTS', projects);

  // Clean up highlighter resources
  await disposeHighlighter();

  console.log(
    `Content build complete. Generated ${blogPosts.length} blog posts, ${talks.length} talks, ${projects.length} projects.`,
  );
  const draftCount = [...blogPosts, ...talks, ...projects].filter((item) => item.draft).length;
  if (draftCount > 0) {
    console.warn(`[build-content] ${draftCount} draft item(s) included in the build (included in the counts above). They are not listed, not in the sitemap and set to noindex.`);
  }
}

buildContent().catch((error: unknown) => {
  console.error('Content build failed:', error);
  process.exit(1);
});
