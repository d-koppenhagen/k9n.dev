import { LiveAnnouncer } from '@angular/cdk/a11y';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Announcer } from './announcer';

describe('Announcer', () => {
  const liveAnnouncer = { announce: vi.fn().mockResolvedValue(undefined) };

  function create(platformId = 'browser') {
    TestBed.configureTestingModule({
      providers: [
        { provide: LiveAnnouncer, useValue: liveAnnouncer },
        { provide: PLATFORM_ID, useValue: platformId },
      ],
    });
    return TestBed.inject(Announcer);
  }

  afterEach(() => {
    liveAnnouncer.announce.mockClear();
    delete (document as unknown as Record<string, unknown>)['ariaNotify'];
  });

  it('should fall back to the live region without ariaNotify', () => {
    create().announce('Saved');
    expect(liveAnnouncer.announce).toHaveBeenCalledWith('Saved', 'polite');
  });

  it('should use assertive politeness in the fallback on request', () => {
    create().announce('Failed', { assertive: true });
    expect(liveAnnouncer.announce).toHaveBeenCalledWith('Failed', 'assertive');
  });

  it('should use document.ariaNotify when available', () => {
    const ariaNotify = vi.fn();
    (document as unknown as Record<string, unknown>)['ariaNotify'] = ariaNotify;
    create().announce('Saved');
    expect(ariaNotify).toHaveBeenCalledWith('Saved', { priority: 'normal' });
    expect(liveAnnouncer.announce).not.toHaveBeenCalled();
  });

  it('should prefer element.ariaNotify and map assertive to high priority', () => {
    const element = document.createElement('div') as unknown as HTMLElement & { ariaNotify: () => void };
    element.ariaNotify = vi.fn();
    create().announce('Failed', { element, assertive: true });
    expect(element.ariaNotify).toHaveBeenCalledWith('Failed', { priority: 'high' });
    expect(liveAnnouncer.announce).not.toHaveBeenCalled();
  });

  it('should mirror the content language on the live region in the fallback', () => {
    const region = document.createElement('div');
    region.className = 'cdk-live-announcer-element';
    document.body.append(region);
    const host = document.createElement('div');
    host.lang = 'en';
    const element = document.createElement('span');
    host.append(element);
    create().announce('Saved', { element });
    expect(region.getAttribute('lang')).toBe('en');
    region.remove();
  });

  it('should do nothing on the server', () => {
    create('server').announce('Saved');
    expect(liveAnnouncer.announce).not.toHaveBeenCalled();
  });
});
