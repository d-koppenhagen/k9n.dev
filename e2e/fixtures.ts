import { expect, test as base } from '@playwright/test';

const APP_ORIGIN = new URL('http://localhost:4200').origin;

/**
 * Test fixtures that make every E2E test hermetic with respect to the network.
 *
 * Pages such as /talks load thumbnails and publisher logos from third-party
 * hosts. On a CI runner these requests can hang. In WebKit a hanging
 * subresource keeps `document.fonts.ready` pending forever, which made the
 * accessibility scan time out in `page.evaluate`. No test asserts on third-party
 * content, so every request that leaves the app origin is aborted right away.
 */
export const test = base.extend<{ blockExternalRequests: void }>({
  blockExternalRequests: [
    async ({ context }, use) => {
      await context.route(
        (url) => url.origin !== APP_ORIGIN && /^https?:$/.test(url.protocol),
        (route) => route.abort(),
      );
      await use();
    },
    { auto: true },
  ],
});

export { expect };
