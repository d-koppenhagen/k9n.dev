# Contributing

This guide covers local development setup for [k9n.dev](https://k9n.dev), an Angular v22 personal website with SSR/SSG, build-time internationalization, and Markdown-based content.

## Prerequisites

- Node.js (LTS)
- [pnpm](https://pnpm.io) — this project's package manager, pinned via Corepack. Enable it once with `corepack enable pnpm` (Corepack ships with Node.js). `npm install` is blocked by an `only-allow pnpm` guard.
- Angular CLI (`pnpm exec ng` or install globally)

## Getting Started

```bash
pnpm install
pnpm run build:content   # Generate content manifests from Markdown
pnpm start               # Start dev server (German locale)
```

Open `http://localhost:4200/` — the app reloads on file changes.

## Available Scripts

| Script | Description |
|--------|-------------|
| `ng serve` | Dev server (German locale, default) |
| `ng serve --configuration=development-en` | Dev server (English locale) |
| `pnpm run preview` | Full production build + local preview server (both locales, redirects) |
| `pnpm run serve:preview` | Serve existing production build without rebuilding |
| `pnpm run build:content` | Parse Markdown content and generate TypeScript manifests |
| `pnpm run build:deploy` | Full production build: content → Angular build (both locales) → post-build |
| `ng build` | Production build (both locale bundles) |
| `ng test` | Run unit tests (Vitest) |
| `ng extract-i18n` | Extract translatable messages to `src/locale/messages.xlf` |

## Project Structure

```
src/
├── app/
│   ├── components/     # Shared UI components (navigation, content-card, language-switcher, …)
│   ├── config/         # Site configuration (locales, URLs, author info)
│   ├── content/        # Generated content manifests (auto-generated, do not edit)
│   ├── directives/     # Custom directives
│   ├── layouts/        # Layout components
│   ├── models/         # TypeScript interfaces (BlogPost, Talk, Project, …)
│   ├── pages/          # Route page components (home, blog, talks, projects, …)
│   └── services/       # Services (meta, content-filter, locale utilities, …)
├── content/            # Markdown source files
│   ├── blog/           # Blog posts (.md with frontmatter)
│   ├── talks/          # Talk entries
│   ├── projects/       # Project entries
│   └── pages/          # Static pages (about, imprint, …)
├── locale/             # Translation files
│   ├── messages.xlf    # Extracted source messages (German)
│   └── messages.en.xlf # English translations
└── styles.css          # Global styles with design tokens

scripts/
├── build-content.ts    # Markdown → TypeScript manifest generator
├── frontmatter.ts      # Frontmatter parsing logic
├── generate-seo.ts     # Generates sitemap.xml, robots.txt, llms.txt
├── post-build.ts       # Post-build steps (404 page, redirect page, SEO files)
└── *.spec.ts           # Script unit tests
```

## Internationalization (i18n)

The app uses Angular's build-time i18n (`@angular/localize`). Each locale produces a separate application bundle. Language switching triggers a full page navigation — this is by design.

### Supported Locales

| Locale | URL Prefix | Translation File |
|--------|-----------|-----------------|
| German (default) | `/de/…` | Source language (no separate file) |
| English | `/en/…` | `src/locale/messages.en.xlf` |

### i18n Workflow: Mark → Extract → Translate → Serve

#### 1. Mark text for translation

In templates — use the `i18n` attribute with a fixed ID:

```html
<h1 i18n="page title|Title for the home page@@homePageTitle">Willkommen</h1>
<button i18n-aria-label="@@navMenuToggle" aria-label="Menü öffnen">☰</button>
```

In TypeScript — use `$localize` tagged templates:

```typescript
const message = $localize`:confirmation|Save success message@@saveSuccess:Erfolgreich gespeichert`;
```

Rules:
- Always use `@@stableId` — auto-generated IDs break when source text changes.
- Format: `i18n="meaning|description@@id"` for templates.
- Format: `` $localize`:meaning|description@@id:text` `` for TypeScript.
- Use `i18n-attrName` for translatable attributes (`i18n-aria-label`, `i18n-placeholder`, `i18n-title`).

#### 2. Extract messages

```bash
ng extract-i18n
```

This regenerates `src/locale/messages.xlf` with all marked translation units.

#### 3. Translate

Open `src/locale/messages.en.xlf` and add or update the `<target>` element for each `<trans-unit>`:

```xml
<trans-unit id="homePageTitle" datatype="html">
  <source>Willkommen</source>
  <target>Welcome</target>
</trans-unit>
```

New translation units from the extract step appear without a `<target>` — add the English translation there.

#### 4. Serve locally

```bash
# German (default)
ng serve

# English
ng serve --configuration=development-en
```

`ng serve` supports only one locale at a time. Switch between configurations to test each locale.

#### 5. Preview both locales together (production-like)

```bash
pnpm run preview
```

Ein Befehl — baut die komplette Produktionsversion und startet einen lokalen Server auf `http://localhost:4200`:
- `/` → JS-basierte Locale-Erkennung → `/de/` oder `/en/`
- `/de/…` → German locale (production bundle)
- `/en/…` → English locale (production bundle)
- `/blog/my-post` → **HTTP 301** → `/de/blog/my-post` (backward compatibility)
- `/de/nonexistent` → 404

Falls du nur den Server ohne erneuten Build starten willst:

```bash
pnpm run serve:preview
```

#### 6. Build both locales

```bash
ng build
```

Production build (`localize: true`) generates both `/de/` and `/en/` bundles in `dist/k9n-dev/browser/`.

### Drafts

Mark a blog post, talk or project as draft with `draft: true` in the frontmatter. This is the only way to do so. The legacy keys `published:` (any value) and `status: draft` (projects) are no longer supported: the build skips such files with a warning.

```yaml
---
title: My unfinished post
draft: true
---
```

A draft is built and reachable by direct link in both locales (`/de/blog/<slug>`, `/en/blog/<slug>`), but it is:

- not listed on the home page, list pages, tag filters, series navigation or pagination
- not in `sitemap.xml`, `llms.txt`, the atproto sync or any other generated file
- served with `<meta name="robots" content="noindex, nofollow">` and without JSON-LD. `robots.txt` has no entry for it on purpose, since a `Disallow` rule would reveal the URL.

`pnpm run build:content` logs a `console.warn` with slug and file path for every draft. Remove `draft: true` to publish.

### Content Language vs. UI Language

Static UI texts (navigation, buttons, labels) are translated via the i18n system. Content (blog posts, talks, projects) is **not translated** — it stays in its authored language.

Each content item declares its language via the frontmatter `language` field:

```yaml
---
title: My Talk
language: en
---
```

- If `language` is absent, it defaults to `de`.
- The `lang` attribute is set on content blocks automatically when the content language differs from the active UI locale.

### Adding a New Locale (Future)

1. Add the locale to `SUPPORTED_LOCALES` in `src/app/config/site.config.ts`
2. Add a `locales` entry in `angular.json` → `i18n` section
3. Create the translation file: `src/locale/messages.{locale}.xlf`
4. Add dev and build configurations in `angular.json`
5. Update the language switcher component and redirect logic

## MDX and components

Blog posts, talks and projects can be written as `.mdx` in addition to `.md`. Both formats run in parallel permanently. `.md` output is unchanged.

- File naming: `slug.mdx` or `slug/README.mdx`, same frontmatter as `.md`. If `README.md` and `README.mdx` exist in one folder, `README.md` wins (the build logs a warning).
- Whitelisted Angular components can be used in the body:

  ```mdx
  <TabGroup toc>
  <Tab label="Angular">

  Any Markdown, several code blocks, text …

  </Tab>
  <Tab label="React">

  …

  </Tab>
  </TabGroup>
  ```

- Uppercase tag = component (must be whitelisted), lowercase tag = raw HTML. Write Markdown bodies flush-left (no indentation) with blank lines around them.
- `import { TabGroup, Tab } from '...'` is optional sugar. It is ignored but validated: every imported name must be whitelisted. No other imports and no `export`.
- MDX is strict. Escape `\{` and `\<` in text, close all tags, do not use autolinks like `<https://...>`, no `{expressions}`. Props are literals only (`label="x"`, `toc`, `toc={true}`, `n={3}`).
- Errors fail `pnpm run build:content` with `file:line:col message`. A broken post never renders silently wrong.
- Nested tab groups are not supported in MDX either.

### How it works

`scripts/mdx.ts` turns the document into a node tree: HTML pieces (Markdown rendered by the same pipeline as `.md`) and component nodes (`{ type: 'component', component, props, children }`). The generated entries get `nodes` (only for `.mdx`) and `content`, a flattened HTML fallback (tabs become `<h4>Label</h4>` + html). At runtime `app-markdown-content` renders `nodes` through `ContentRenderer`. Legacy `.md` content (string with tab markers) is converted to the same node shape, so there is one render path.

### How to add a component

1. Create an Angular component with an input per prop, and `children = input.required<ContentNode[]>()` if it takes children. Prop names map 1:1 to Angular input names.
2. Register it in `src/app/components/content-renderer/content-registry.ts` (`CONTENT_COMPONENTS`). Only registered names render; unknown names render nothing.
3. Add an entry in `scripts/mdx-components.ts` (props, required props, allowed children, parent).
4. Add a spec and document the component here.

Child-only components like `Tab` are not registry entries. They exist only in `scripts/mdx-components.ts`, and their parent's adapter (here `ContentTabGroup` for `TabGroup`) renders them. `content-registry.spec.ts` checks that every other build-time entry has a runtime entry.

### Demo components

Interactive demos for posts live in `src/app/demos/`, one directory per demo (`<name>/<name>.ts|html|css|spec.ts`). They have no Slidev or Vue dependencies, use the design tokens and signals. Demos are English only: texts are written directly in English (no `i18n`, no `$localize`, no xlf entries) and every demo sets `host: { lang: 'en' }`. All are registered in both registries and usable at the top level of MDX:

| Component | Props | Children |
| --- | --- | --- |
| `<ColorSchemeDemo />` | none | none |
| `<ContrastColorDemo />` | none | none |
| `<ColorMixDemo />` | none | none |
| `<FocusRingDemo />` | none | none |
| `<StarRatingDemo />` | none | none |
| `<PreferenceProbe />` | none | none |
| `<ReducedMotionDemo />` | none | none |
| `<ContrastPreferenceDemo />` | none | none |
| `<ForcedColorsDemo />` | none | none |
| `<TextReflowDemo />` | none | none |
| `<TextScaleDemo />` | none | none |
| `<FutureFeature title="…" status="experimental\|progress\|baseline" badge="…" href="…" linkLabel="…">` | `title` (required), `status` (default `experimental`), `badge`, `href`, `linkLabel` | Markdown |

`ContentRenderer` only passes `children` to components that declare a `children` input.

### Related tools

- `:::tabs` remains supported in `.md` as the legacy syntax. It is not migrated.
- dev.to export flattens MDX tabs like `:::tabs` (`#### Label` sections). The atproto sync resolves `.mdx` files.

## Tabs in Markdown

Any Markdown content (blog, talks, projects) can contain tabs. A tab holds arbitrary block Markdown: text, links, images, lists, several code blocks.

````markdown
:::tabs toc

:::tab "Angular"
Any Markdown, several code blocks, text …

```bash
ng add @angular/cdk
```
:::

:::tab "React"
…
:::

:::
````

- Only openers carry a name (`:::tabs`, `:::tab "Label"`). A bare `:::` closes the innermost open container.
- Lines inside fenced code blocks (``` or ~~~, any length) are ignored by the container scanner, so a code block may contain `:::`.
- Label: quoted string after `tab` (`"…"` or `'…'`). Without a label the tab is called `Tab 1`, `Tab 2`, …
- Shorthand: inside `:::tabs`, a fenced code block with `tab="Label"` in its info string becomes a tab holding just that block (label fallback: the language name):

  ````markdown
  :::tabs
  ```html tab="HTML"
  <button>Save</button>
  ```
  ```js tab="JavaScript"
  document.querySelector('button').focus();
  ```
  :::
  ````

- Malformed input (unclosed container, `:::tab` outside `:::tabs`, empty group, other content directly inside the group) is rendered as plain Markdown. It never fails the build.

### Table of contents (`toc`)

`:::tabs toc` adds every tab of the group to the table of contents as a level 3 entry (below the preceding h2). Without `toc`, tab labels do not appear in the TOC.

### URL fragments

- Every tab gets an id: the slug of its label, de-duplicated together with the heading ids (`Angular` → `#angular`, `Vue 3` → `#vue-3`; a tab named like an existing heading gets `-1`). The id is on the `role="tab"` element. Labels are not translated.
- A URL fragment equal to a tab id selects that tab and scrolls to it. A fragment that points to an element inside an inactive tab (for example a heading) selects the containing tab, then scrolls to the element. Direct loads and Router navigation (TOC links) both work.
- Clicking a tab of a `toc` group writes its id to the URL (`history.replaceState`: no scrolling, no new history entry). Other groups never change the URL.
- The server renders the first tab and has no fragment; the tab is selected after hydration.

### Behaviour and limitations

- The height of a tab group follows the active tab. The group is shorter or taller when you switch tabs, content below moves accordingly.
- All panels are in the prerendered HTML. Without JavaScript only the first tab is shown.
- Nested tab groups are not supported (a `:::tabs` inside a tab stays plain text; in MDX a component inside a `Tab` is a build error).
- There is no scroll-spy in the table of contents, so headings inside inactive tabs cannot leave it with a stuck highlight.
- Inactive panels are `display: none`. Mermaid diagrams inside tabs are rendered once when the page loads (also in hidden panels) and are not re-rendered when their tab is shown. Not verified in a browser: if a diagram in a non-first tab looks wrong, put it in the first tab or outside the tabs. Images in inactive tabs cannot be opened in the lightbox until their tab is shown.
- If a `toc` group tab was clicked (URL rewritten by `replaceState`), the Router still holds the old URL. Links to the fragment the Router already holds are treated as an ignored same-URL navigation; `TabFragment` handles that event, so the tab is selected anyway.
- dev.to export (`scripts/devto-update.js`) flattens tabs into `#### Label` sections.

## Testing

```bash
# Angular unit tests
ng test

# Script unit tests (frontmatter, SEO generation, redirect page, etc.)
pnpm exec vitest run scripts/
```

Tests use Vitest. Angular tests run via the `@angular/build:unit-test` builder. Script tests run directly with Vitest.

## Build & Deploy

The full deployment build pipeline:

```bash
pnpm run build:deploy
```

This runs:
1. `build:content` — Parse Markdown sources into TypeScript manifests
2. `ng build` — Compile both locale bundles with prerendering
3. `post-build.ts` — Generate 404 page, root redirect, legacy redirect pages, sitemap.xml, robots.txt, llms.txt

Output structure:

```
dist/k9n-dev/browser/
├── de/           # German prerendered pages
├── en/           # English prerendered pages
├── blog/         # Legacy redirect pages (301 → /de/blog/…)
├── talks/        # Legacy redirect pages (301 → /de/talks/…)
├── projects/     # Legacy redirect pages (301 → /de/projects/…)
├── index.html    # Root redirect (detects locale, redirects to /de/ or /en/)
├── 404.html      # Not-found page (with fallback redirect for prefix-less URLs)
├── sitemap.xml   # Multilingual sitemap with hreflang
├── robots.txt
└── llms.txt      # LLM-friendly content listing with language annotations
```

### Backward Compatibility (Legacy URLs)

Old URLs without locale prefix (e.g., `/blog/my-post`, `/projects/my-project`) are preserved via:
1. **Static redirect pages** — `post-build.ts` generates an HTML page at each legacy path with `<meta http-equiv="refresh">` + canonical link pointing to the `/de/`-prefixed version.
2. **404.html fallback** — For any prefix-less path not covered by static pages, the 404.html contains JS that detects the locale and redirects.
3. **`serve-static.ts`** — The local preview server issues real HTTP 301 redirects for prefix-less paths.

This ensures Google and other crawlers don't see broken pages after the i18n migration.

## Code Style

See [AGENTS.md](./AGENTS.md) for comprehensive coding conventions including:
- TypeScript and Angular best practices
- Naming conventions (no type suffixes)
- Component patterns (signals, OnPush, inject())
- Accessibility requirements (AXE, WCAG AA)
- CSS design tokens and mobile-first approach
- i18n marking conventions
