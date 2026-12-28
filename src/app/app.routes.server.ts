import { RenderMode, ServerRoute } from '@angular/ssr';
import { BLOG_POSTS, DRAFT_BLOG_POSTS } from './content/blog-posts.generated';
import { TALKS, DRAFT_TALKS } from './content/talks.generated';
import { PROJECTS, DRAFT_PROJECTS } from './content/projects.generated';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      // Drafts are prerendered too (direct link only)
      return [...BLOG_POSTS, ...DRAFT_BLOG_POSTS]
        .filter(post => !post.publishedAt)
        .map(post => ({ slug: post.slug }));
    },
  },
  {
    path: 'talks/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return [...TALKS, ...DRAFT_TALKS].map(talk => ({ slug: talk.slug }));
    },
  },
  {
    path: 'projects/:slug',
    renderMode: RenderMode.Prerender,
    async getPrerenderParams() {
      return [...PROJECTS, ...DRAFT_PROJECTS].map(project => ({ slug: project.slug }));
    },
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
