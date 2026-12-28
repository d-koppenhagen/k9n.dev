import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const POST = 'src/content/blog/2027-01-user-preferences-css/README.mdx';
const isPublished = /^published:\s*true\s*$/m.test(readFileSync(POST, 'utf8'));

test('reduced motion demo: the boxes travel along the track once the animation is started', async ({ page }) => {
  // The demo lives in the blog post only, so there is no page to test while the post is a draft.
  test.skip(!isPublished, 'The post with the demo is not published yet');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/blog/2027-01-user-preferences-css', { waitUntil: 'domcontentloaded' });
  const demo = page.locator('app-reduced-motion-demo');
  const button = demo.getByRole('button', { name: 'Start animation' });
  await button.scrollIntoViewIfNeeded();
  const box = demo.locator('.rm-box--ignores');
  const offset = () => box.evaluate((el) => el.getBoundingClientRect().x - (el.parentElement as HTMLElement).getBoundingClientRect().x);
  await expect.poll(offset).toBe(0);
  await button.click();
  await expect(demo.getByRole('button', { name: 'Pause animation' })).toBeVisible();
  await expect.poll(offset).toBeGreaterThan(20);
});
