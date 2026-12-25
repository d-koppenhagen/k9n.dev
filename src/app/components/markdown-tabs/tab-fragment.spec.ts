import { PLATFORM_ID, effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { TabFragment } from './tab-fragment';

describe('TabFragment', () => {
  function setup(platform: 'browser' | 'server' = 'browser') {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), { provide: PLATFORM_ID, useValue: platform }],
    });
    return { router: TestBed.inject(Router), service: TestBed.inject(TabFragment) };
  }

  it('is null without a fragment', async () => {
    const { router, service } = setup();
    await router.navigateByUrl('/post');
    expect(service.fragment()).toBeNull();
  });

  it('follows the fragment of navigations', async () => {
    const { router, service } = setup();
    await router.navigateByUrl('/post#vue-3');
    expect(service.fragment()).toBe('vue-3');
    await router.navigateByUrl('/post#react');
    expect(service.fragment()).toBe('react');
    await router.navigateByUrl('/other');
    expect(service.fragment()).toBeNull();
  });

  it('notifies again when the same fragment is navigated to again (ignored same-URL navigation)', async () => {
    const { router, service } = setup();
    await router.navigateByUrl('/post#vue-3');
    const seen: (string | null)[] = [];
    TestBed.runInInjectionContext(() => effect(() => seen.push(service.fragment())));
    TestBed.tick();
    expect(seen).toEqual(['vue-3']);
    await router.navigateByUrl('/post#vue-3');
    TestBed.tick();
    expect(seen).toEqual(['vue-3', 'vue-3']);
  });

  it('stays null on the server', async () => {
    const { router, service } = setup('server');
    await router.navigateByUrl('/post#vue-3');
    expect(service.fragment()).toBeNull();
  });
});
