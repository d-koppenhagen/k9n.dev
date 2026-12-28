import { expect, test } from '@playwright/test';
test('reduced motion demo: the boxes travel along the track once the animation is started', async ({ page }) => {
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
