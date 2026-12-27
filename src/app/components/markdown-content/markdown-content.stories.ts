import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MarkdownContent } from './markdown-content';

const sampleHtml = `
<h2 id="introduction">Introduction</h2>
<p>This is a sample blog post rendered as HTML content. It demonstrates how the markdown content component handles various elements.</p>
<h3 id="code-example">Code Example</h3>
<pre><code class="language-typescript">const greeting = 'Hello, Angular!';
console.log(greeting);</code></pre>
<h2 id="features">Features</h2>
<ul>
  <li>Responsive typography</li>
  <li>Code highlighting</li>
  <li>Mermaid diagram support</li>
</ul>
<blockquote><p>Angular is a platform for building mobile and desktop web applications.</p></blockquote>
<h2 id="conclusion">Conclusion</h2>
<p>That's all for this demo content.</p>
`;

const mermaidHtml = `
<h2 id="diagram">Diagram</h2>
<p>Below is a mermaid diagram:</p>
<pre class="mermaid">
graph TD
  A[Start] --> B{Decision}
  B -->|Yes| C[Do something]
  B -->|No| D[Do something else]
  C --> E[End]
  D --> E
</pre>
`;

const meta: Meta<MarkdownContent> = {
  title: 'Components/MarkdownContent',
  component: MarkdownContent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<MarkdownContent>;

export const Default: Story = {
  args: {
    content: sampleHtml,
  },
};

export const WithMermaidDiagram: Story = {
  args: {
    content: mermaidHtml,
  },
};

export const ShortContent: Story = {
  args: {
    content: '<p>A short paragraph of text for a minimal content block.</p>',
  },
};

export const WithImages: Story = {
  args: {
    content: `
<h2 id="gallery">Image Gallery</h2>
<p>Click on any image below to open it in a lightbox.</p>
<p><img src="https://picsum.photos/seed/angular1/800/400" alt="Sample landscape image" /></p>
<p>Some text between images to show mixed content.</p>
<p><img src="https://picsum.photos/seed/angular2/600/600" alt="Sample square image" /></p>
`,
  },
};

export const WithCodeTabs: Story = {
  args: {
    content: `
<h2 id="code-tabs">Code tabs</h2>
<p>Consecutive code blocks rendered from a <code>:::tabs</code> container.</p>
<!--tabs-start-->
<!--tab:HTML:html-->
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#7ee787">&lt;button</span><span style="color:#79c0ff"> id</span><span style="color:#f0f3f6">=</span><span style="color:#a5d6ff">"save"</span><span style="color:#7ee787">&gt;</span><span style="color:#f0f3f6">Save</span><span style="color:#7ee787">&lt;/button&gt;</span></span></code></pre>
<!--tab:JavaScript:javascript-->
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#ff7b72">const</span><span style="color:#f0f3f6"> button </span><span style="color:#ff7b72">=</span><span style="color:#f0f3f6"> document.</span><span style="color:#d2a8ff">querySelector</span><span style="color:#f0f3f6">(</span><span style="color:#a5d6ff">'#save'</span><span style="color:#f0f3f6">);</span></span>
<span class="line"><span style="color:#f0f3f6">button.</span><span style="color:#d2a8ff">addEventListener</span><span style="color:#f0f3f6">(</span><span style="color:#a5d6ff">'click'</span><span style="color:#f0f3f6">, () </span><span style="color:#ff7b72">=&gt;</span><span style="color:#f0f3f6"> {</span></span>
<span class="line"><span style="color:#f0f3f6">  button.</span><span style="color:#d2a8ff">ariaNotify</span><span style="color:#f0f3f6">(</span><span style="color:#a5d6ff">'Draft saved.'</span><span style="color:#f0f3f6">);</span></span>
<span class="line"><span style="color:#f0f3f6">});</span></span></code></pre>
<!--tab:CSS:css-->
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#7ee787">button</span><span style="color:#f0f3f6"> { </span><span style="color:#79c0ff">color</span><span style="color:#f0f3f6">: </span><span style="color:#79c0ff">rebeccapurple</span><span style="color:#f0f3f6">; }</span></span></code></pre>
<!--tabs-end-->
<p>Text after the tabs.</p>
`,
  },
};

/**
 * Generic tabs (`:::tabs toc` with `:::tab "Label"`): prose, lists, links and several
 * code blocks per tab. Open the story with `#vue-3` or `#vue-details` in the URL to
 * select a tab from the fragment.
 */
export const WithGenericTabs: Story = {
  args: {
    content: `
<h2 id="frameworks">Frameworks</h2>
<p>Each tab holds a complete section.</p>
<!--tabs-start:toc-->
<!--tab:Angular:angular-->
<p>Angular ships a helper in the <a href="https://material.angular.dev/cdk/a11y/overview">CDK</a>.</p>
<ul><li>Install the CDK</li><li>Inject the service</li></ul>
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#f0f3f6">ng add @angular/cdk</span></span></code></pre>
<p>Then use it in a component:</p>
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#f0f3f6">inject(LiveAnnouncer).announce(&#39;Saved&#39;);</span></span></code></pre>
<!--tab:Vue%203:vue-3-->
<p>For Vue use the announcer plugin.</p>
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#f0f3f6">npm install @vue-a11y/announcer</span></span></code></pre>
<p id="vue-details">Details that can be linked directly: <code>#vue-details</code>.</p>
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#f0f3f6">polite(&#39;Saved&#39;);</span></span></code></pre>
<!--tab:React:react-->
<p>For React call <code>announce()</code>.</p>
<pre class="shiki github-dark-high-contrast" style="background-color:#0a0c10;color:#f0f3f6" tabindex="0"><code><span class="line"><span style="color:#f0f3f6">announce(&#39;Saved&#39;);</span></span></code></pre>
<!--tabs-end-->
<h2 id="after">After the tabs</h2>
<p>Text after the tabs.</p>
`,
  },
};

/** MDX content: a node tree with a `TabGroup` (toc) and two `Tab` nodes. */
export const WithComponentNodes: Story = {
  args: {
    content: '',
    nodes: [
      { type: 'html', html: '<h2 id="nodes">Component nodes</h2><p>Rendered from a node tree.</p>' },
      {
        type: 'component',
        component: 'TabGroup',
        props: { toc: true },
        children: [
          { type: 'component', component: 'Tab', props: { label: 'Angular', id: 'angular' }, children: [{ type: 'html', html: '<p>Angular tab</p>' }] },
          { type: 'component', component: 'Tab', props: { label: 'React', id: 'react' }, children: [{ type: 'html', html: '<p>React tab</p>' }] },
        ],
      },
    ],
  },
};
