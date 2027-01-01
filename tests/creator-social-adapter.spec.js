const { test, expect } = require('@playwright/test');

test.describe('Creator Studio platform adapter', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/creator-studio.html');
  });

  test('offers six platform presets and exports the selected formats without changing the source artboard', async ({ page }) => {
    const source = page.locator('#creator-canvas');
    const before = await source.evaluate(c => ({ width: c.width, height: c.height }));
    await expect(page.locator('#platform-adapter')).toBeVisible();
    await expect(page.locator('#platform-adapter input[type=checkbox]')).toHaveCount(6);
    await page.locator('#platform-adapter input[value="linkedin"]').check();
    await page.locator('#platform-adapter input[value="youtube"]').check();
    const filenames = [];
    page.on('download', download => filenames.push(download.suggestedFilename()));
    await page.locator('#creator-adapter-export').click();
    await expect(page.locator('#creator-adapter-status')).toContainText('Done — 5 PNG formats exported', { timeout: 15000 });
    await expect.poll(() => filenames.length).toBe(5);
    expect(filenames).toContain('creator-instagram-post.png');
    expect(filenames).toContain('creator-instagram-portrait.png');
    expect(filenames).toContain('creator-story-reel.png');
    expect(filenames).toContain('creator-linkedin-post.png');
    expect(filenames).toContain('creator-youtube-thumbnail.png');
    await expect(source).toHaveJSProperty('width', before.width);
    await expect(source).toHaveJSProperty('height', before.height);
  });

  test('exports platform formats as JPEG using the shared quality setting', async ({ page }) => {
    await page.locator('#platform-adapter input[type=checkbox]').uncheck();
    await page.locator('#platform-adapter input[value="instagram-square"]').check();
    await page.locator('#creator-export-format').selectOption('jpeg');
    await page.locator('#creator-export-quality').fill('68');
    const downloadPromise=page.waitForEvent('download');
    await page.locator('#creator-adapter-export').click();
    expect((await downloadPromise).suggestedFilename()).toBe('creator-instagram-post.jpg');
    await expect(page.locator('#creator-adapter-status')).toContainText('Done — 1 JPG formats exported');
  });

  test('requires at least one selected format', async ({ page }) => {
    await page.locator('#creator-adapter-clear').click();
    await page.locator('#creator-adapter-export').click();
    await expect(page.locator('#creator-adapter-status')).toHaveText('Select at least one platform format.');
  });

  test('supports fit and crop adaptation modes', async ({ page }) => {
    await page.locator('#creator-adapter-fit').selectOption('cover');
    await expect(page.locator('#creator-adapter-fit')).toHaveValue('cover');
    await page.locator('#creator-adapter-fit').selectOption('contain');
    await expect(page.locator('#creator-adapter-fit')).toHaveValue('contain');
  });
});
