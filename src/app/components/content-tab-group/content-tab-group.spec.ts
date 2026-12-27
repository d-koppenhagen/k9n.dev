import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import type { ContentNode } from '../../models/content-node.model';
import { ContentTabGroup } from './content-tab-group';

describe('ContentTabGroup', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'browser' }] }));

  it('renders Tab children as accessible tabs', () => {
    const children: ContentNode[] = [
      { type: 'component', component: 'Tab', props: { label: 'One', id: 'one' }, children: [{ type: 'html', html: '<p>First</p>' }] },
      { type: 'component', component: 'Tab', props: { label: 'Two', id: 'two' }, children: [{ type: 'html', html: '<p>Second</p>' }] },
    ];
    const fixture = TestBed.createComponent(ContentTabGroup);
    fixture.componentRef.setInput('children', children);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="tablist"]')).not.toBeNull();
    expect(Array.from(el.querySelectorAll('[role="tab"]')).map((t) => t.id)).toEqual(['one', 'two']);
    expect(el.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);
  });
});
