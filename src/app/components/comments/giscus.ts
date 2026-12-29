import { Service } from '@angular/core';
import { GISCUS_CONFIG } from '../../config/giscus.config';

export type GiscusTheme = 'light' | 'dark';

export interface GiscusOptions {
  /** Shared discussion key. DE and EN pages use the same term, so they share one thread. */
  term: string;
  lang: string;
  theme: GiscusTheme;
}

const GISCUS_ORIGIN = 'https://giscus.app';
const LOAD_TIMEOUT_MS = 15000;

/**
 * Loads the giscus client script and talks to its iframe.
 * Imported lazily (dynamic `import()`), so none of this ships before a visitor asks for comments.
 */
@Service()
export class Giscus {
  /**
   * Resolves once the giscus iframe has loaded or reports that it has rendered.
   * The iframe `load` event is the primary signal: giscus posts no message when it has nothing to
   * resize or emit (e.g. no discussion exists yet and metadata is off).
   */
  load(container: HTMLElement, options: GiscusOptions): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const done = () => {
        cleanup();
        resolve();
      };
      const watchFrame = () => {
        const frame = container.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
        if (!frame) return;
        observer.disconnect();
        frame.addEventListener('load', done, { once: true });
      };
      const observer = new MutationObserver(watchFrame);
      observer.observe(container, { childList: true, subtree: true });
      const cleanup = () => {
        observer.disconnect();
        window.removeEventListener('message', onMessage);
        clearTimeout(timer);
      };
      const onMessage = (event: MessageEvent) => {
        if (event.origin === GISCUS_ORIGIN && typeof event.data === 'object' && event.data && 'giscus' in event.data) {
          done();
        }
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('giscus timed out'));
      }, LOAD_TIMEOUT_MS);
      window.addEventListener('message', onMessage);

      const script = document.createElement('script');
      script.src = `${GISCUS_ORIGIN}/client.js`;
      script.async = true;
      script.crossOrigin = 'anonymous';
      const attributes: Record<string, string> = {
        'data-repo': GISCUS_CONFIG.repo,
        'data-repo-id': GISCUS_CONFIG.repoId,
        'data-category': GISCUS_CONFIG.category,
        'data-category-id': GISCUS_CONFIG.categoryId,
        'data-mapping': 'specific',
        'data-term': options.term,
        'data-strict': '1',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': options.theme,
        'data-lang': options.lang,
      };
      for (const [name, value] of Object.entries(attributes)) {
        script.setAttribute(name, value);
      }
      script.addEventListener('error', () => {
        cleanup();
        reject(new Error('giscus script failed to load'));
      });
      container.appendChild(script);
    });
  }

  setTheme(container: HTMLElement, theme: GiscusTheme): void {
    const frame = container.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme } } }, GISCUS_ORIGIN);
  }
}
