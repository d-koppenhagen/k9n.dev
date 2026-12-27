import { TestBed } from '@angular/core/testing';
import { MDX_COMPONENTS } from '../../../../scripts/mdx-components';
import { CONTENT_COMPONENTS } from './content-registry';

/** Components that only exist as children of a registered parent and are rendered by its adapter. */
const CHILD_ONLY = ['Tab'];

describe('component registries', () => {
  it('should have a runtime entry for every non-child entry in MDX_COMPONENTS', () => {
    const runtime = TestBed.inject(CONTENT_COMPONENTS);
    const missing = Object.keys(MDX_COMPONENTS).filter((name) => !CHILD_ONLY.includes(name) && !Object.hasOwn(runtime, name));
    expect(missing).toEqual([]);
  });

  it('should only exempt components that declare a parent', () => {
    for (const name of CHILD_ONLY) {
      expect(MDX_COMPONENTS[name]?.parent, name).toBeDefined();
    }
  });

  it('should not register child-only components at runtime', () => {
    const runtime = TestBed.inject(CONTENT_COMPONENTS);
    for (const name of CHILD_ONLY) {
      expect(Object.hasOwn(runtime, name), name).toBe(false);
    }
  });
});
