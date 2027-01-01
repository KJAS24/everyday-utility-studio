const { test, expect } = require('@playwright/test');

test.describe('Homepage workspace navigation', () => {
  test('Creator Studio tile opens the standalone Creator Studio page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Creator Studio/i }).click();
    await expect(page).toHaveURL(/\\/creator-studio\\.html$/);
    await expect(page.getByRole('heading', { name: /Make something worth sharing/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Creator Studio sections' })).toBeVisible();
  });

  test('in-page workspace tiles continue to open their workspace', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Photo Resizer/i }).click();
    await expect(page).toHaveURL(/#photo-resizer$/);
    await expect(page.locator('#photo-resizer')).toBeVisible();
  });
});
