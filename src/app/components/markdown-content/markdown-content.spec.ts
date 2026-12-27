import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { MarkdownContent } from './markdown-content';
import type { ContentNode } from '../../models/content-node.model';

@Component({
  template: `<app-markdown-content [content]="content" />`,
  imports: [MarkdownContent],
})
class TestHost {
  content = '';
}

describe('MarkdownContent', () => {
  beforeEach(async () => {
    // Mock matchMedia for theme service
    Object.defineProperty(window, 'matchMedia', {
      value: () => ({
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: () => false,
      }),
      writable: true,
      configurable: true,
    });

    await TestBed.configureTestingModule({
      imports: [TestHost],
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    }).compileComponents();
  });

  function createComponent(content: string) {
    const fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.content = content;
    fixture.detectChanges();
    return fixture;
  }

  describe('rendering', () => {
    it('should render HTML content via innerHTML', () => {
      const fixture = createComponent('<p>Hello World</p>');
      const content = fixture.nativeElement.querySelector('.markdown-content');
      expect(content.innerHTML).toContain('<p>Hello World</p>');
    });

    it('should render complex HTML structures', () => {
      const html = '<h2 id="intro">Intro</h2><p>Some text</p><ul><li>Item 1</li></ul>';
      const fixture = createComponent(html);
      const content = fixture.nativeElement.querySelector('.markdown-content');
      expect(content.querySelector('h2')).toBeTruthy();
      expect(content.querySelector('ul li')).toBeTruthy();
    });

    it('should render different content from different inputs', () => {
      const fixture = createComponent('<p>Updated</p>');
      const el = fixture.nativeElement.querySelector('.markdown-content');
      expect(el.textContent).toContain('Updated');
    });

    it('should render empty content when content is empty string', () => {
      const fixture = createComponent('');
      const el = fixture.nativeElement.querySelector('.markdown-content');
      expect(el.textContent.trim()).toBe('');
    });
  });

  describe('code blocks', () => {
    it('should render preformatted code blocks', () => {
      const htmlContent = '<pre class="shiki"><code><span>const x = 1;</span></code></pre>';
      const fixture = createComponent(htmlContent);
      const el = fixture.nativeElement.querySelector('.markdown-content');
      expect(el.querySelector('pre')).toBeTruthy();
      expect(el.querySelector('code')).toBeTruthy();
    });
  });

  describe('code tabs', () => {
    const tabsHtml =
      '<!--tabs-start-->\n<!--tab:HTML:html-->\n<pre><code>html code</code></pre>\n' +
      '<!--tab:JS%20x:js-x-->\n<pre><code>js code</code></pre>\n<!--tabs-end-->\n';

    it('should render tab groups as tabs inside the article and keep surrounding html', () => {
      const fixture = createComponent(`<p>Before</p>${tabsHtml}<p>After</p>`);
      const article = fixture.nativeElement.querySelector('article.markdown-content');
      const tabs = Array.from(article.querySelectorAll('[role="tab"]')) as HTMLElement[];
      expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['HTML', 'JS x']);
      expect(article.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
      expect(article.textContent).toContain('Before');
      expect(article.textContent).toContain('After');
      expect(article.textContent).toContain('js code');
    });

    it('should render generic tabs with prose, ids and the toc flag', () => {
      const html =
        '<!--tabs-start:toc-->\n<!--tab:Angular:angular-->\n<p>Intro <a href="#x">link</a></p>\n<pre><code>a</code></pre>\n' +
        '<!--tab:Vue%203:vue-3-->\n<p>Vue text</p>\n<!--tabs-end-->\n';
      const fixture = createComponent(html);
      const article = fixture.nativeElement.querySelector('article.markdown-content');
      const tabs = Array.from(article.querySelectorAll('[role="tab"]')) as HTMLElement[];
      expect(tabs.map((tab) => tab.id)).toEqual(['angular', 'vue-3']);
      expect(article.querySelector('[role="tabpanel"] a')?.getAttribute('href')).toBe('#x');
      expect(article.textContent).toContain('Vue text');
    });

    it('should fall back to plain html for unbalanced markers', () => {
      const fixture = createComponent('<!--tabs-start--><pre><code>solo</code></pre>');
      const article = fixture.nativeElement.querySelector('.markdown-content');
      expect(article.querySelector('[role="tablist"]')).toBeNull();
      expect(article.querySelector('pre')?.textContent).toBe('solo');
    });

    it('should update when the content changes', () => {
      const fixture = TestBed.createComponent(MarkdownContent);
      fixture.componentRef.setInput('content', tabsHtml);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[role="tablist"]')).not.toBeNull();
      fixture.componentRef.setInput('content', '<p>Plain</p>');
      fixture.detectChanges();
      const article = fixture.nativeElement.querySelector('.markdown-content');
      expect(article.querySelector('[role="tablist"]')).toBeNull();
      expect(article.textContent).toContain('Plain');
    });
  });
  describe('nodes input', () => {
    const nodes: ContentNode[] = [
      { type: 'html', html: '<p>Before</p>' },
      {
        type: 'component',
        component: 'TabGroup',
        props: { toc: true },
        children: [
          { type: 'component', component: 'Tab', props: { label: 'HTML', id: 'html' }, children: [{ type: 'html', html: '<pre><code>html code</code></pre>' }] },
          { type: 'component', component: 'Tab', props: { label: 'JS x', id: 'js-x' }, children: [{ type: 'html', html: '<pre><code>js code</code></pre>' }] },
        ],
      },
    ];

    it('should render nodes instead of content', () => {
      const fixture = TestBed.createComponent(MarkdownContent);
      fixture.componentRef.setInput('content', '<p>Ignored</p>');
      fixture.componentRef.setInput('nodes', nodes);
      fixture.detectChanges();
      const article = fixture.nativeElement.querySelector('article.markdown-content');
      expect(article.textContent).toContain('Before');
      expect(article.textContent).not.toContain('Ignored');
      expect(article.querySelectorAll('[role="tab"]')).toHaveLength(2);
    });

    it('should render the same tab DOM as the legacy marker html', () => {
      const legacy =
        '<p>Before</p><!--tabs-start:toc-->\n<!--tab:HTML:html-->\n<pre><code>html code</code></pre>\n' +
        '<!--tab:JS%20x:js-x-->\n<pre><code>js code</code></pre>\n<!--tabs-end-->\n';
      const fromLegacy = TestBed.createComponent(MarkdownContent);
      fromLegacy.componentRef.setInput('content', legacy);
      fromLegacy.detectChanges();
      const fromNodes = TestBed.createComponent(MarkdownContent);
      fromNodes.componentRef.setInput('content', '');
      fromNodes.componentRef.setInput('nodes', nodes);
      fromNodes.detectChanges();
      const tabsHtml = (el: HTMLElement) => el.querySelector('app-markdown-tabs')?.innerHTML.replace(/<!--.*?-->/g, '').replace(/ng-tabpanel-[\w]+-\d+/g, 'ng-tabpanel');
      expect(tabsHtml(fromNodes.nativeElement)).toBe(tabsHtml(fromLegacy.nativeElement));
    });
  });
});
