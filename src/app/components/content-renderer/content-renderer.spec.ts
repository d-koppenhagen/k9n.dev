import { TestBed } from '@angular/core/testing';
import { Component, PLATFORM_ID, input } from '@angular/core';
import type { ContentNode } from '../../models/content-node.model';
import { ContentRenderer } from './content-renderer';
import { CONTENT_COMPONENTS } from './content-registry';

@Component({ selector: 'app-test-callout', template: '<aside>{{ title() }}</aside>' })
class TestCallout {
  readonly title = input('');
  readonly children = input<ContentNode[]>([]);
}

const tabGroup: ContentNode = {
  type: 'component',
  component: 'TabGroup',
  props: { toc: true },
  children: [
    { type: 'component', component: 'Tab', props: { label: 'One', id: 'one' }, children: [{ type: 'html', html: '<p>First</p>' }] },
    { type: 'component', component: 'Tab', props: { label: 'Two', id: 'two' }, children: [{ type: 'html', html: '<p>Second</p>' }] },
  ],
};

describe('ContentRenderer', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      value: () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
      writable: true,
      configurable: true,
    });
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] });
  });

  function render(nodes: ContentNode[]): HTMLElement {
    const fixture = TestBed.createComponent(ContentRenderer);
    fixture.componentRef.setInput('nodes', nodes);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('renders html nodes in a markdown-segment', () => {
    const el = render([{ type: 'html', html: '<p>Hello</p>' }]);
    expect(el.querySelector('div.markdown-segment p')?.textContent).toBe('Hello');
  });

  it('renders a TabGroup with tablist, tab and tabpanel roles', () => {
    const el = render([tabGroup]);
    expect(el.querySelector('app-markdown-tabs [role="tablist"]')).not.toBeNull();
    expect(el.querySelectorAll('[role="tab"]')).toHaveLength(2);
    expect(el.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
  });

  it('renders nothing for unknown components and prototype names', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const el = render([
      { type: 'component', component: 'Nope', props: {}, children: [] },
      { type: 'component', component: 'constructor', props: {}, children: [] },
      { type: 'component', component: 'Tab', props: { label: 'x', id: 'x' }, children: [] },
    ]);
    expect(el.innerHTML.replace(/<!--.*?-->/g, '').trim()).toBe('');
    warn.mockRestore();
  });

  it('resolves components added through the token', () => {
    TestBed.overrideProvider(CONTENT_COMPONENTS, { useValue: { Callout: TestCallout } });
    const el = render([{ type: 'component', component: 'Callout', props: { title: 'Hi' }, children: [] }]);
    expect(el.querySelector('aside')?.textContent).toBe('Hi');
  });
});
