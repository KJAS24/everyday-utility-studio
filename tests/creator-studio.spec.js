const { test, expect } = require('@playwright/test');

test.describe('Creator Studio foundation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/creator-studio.html');
    await page.evaluate(() => localStorage.clear());
  });

  test('renders a design and changes canvas dimensions by format', async ({ page }) => {
    const canvas = page.locator('#creator-canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('width', '1080');
    await page.locator('#creator-format').selectOption('portrait');
    await expect(canvas).toHaveAttribute('height', '1920');
    await expect(page.locator('#creator-dimensions')).toContainText('1,080 × 1,920');
  });

  test('updates the design preview when the heading changes', async ({ page }) => {
    const before = await page.locator('#creator-canvas').evaluate(el => el.toDataURL());
    await page.locator('#creator-title').fill('A fresh creator studio design');
    const after = await page.locator('#creator-canvas').evaluate(el => el.toDataURL());
    expect(after).not.toBe(before);
  });

  test('builds a structured content brief and copies are available', async ({ page }) => {
    await page.locator('#creator-topic').fill('Launching a new service');
    await page.locator('#creator-audience').fill('Local businesses');
    await page.locator('#creator-channel').selectOption('carousel');
    await page.locator('#creator-outline').click();
    await expect(page.locator('#creator-brief')).toContainText('Slide 1');
    await expect(page.locator('#creator-brief')).toContainText('Launching a new service');
    await expect(page.locator('#creator-copy-brief')).toBeEnabled();
  });

  test('saves and restores a brand kit locally', async ({ page }) => {
    await page.locator('#brand-name').fill('Northstar Studio');
    await page.locator('#brand-primary').fill('#123456');
    await page.locator('#brand-save').click();
    await expect(page.locator('#brand-status')).toContainText('saved locally');
    await page.reload();
    await expect(page.locator('#brand-name')).toHaveValue('Northstar Studio');
    await expect(page.locator('#brand-primary')).toHaveValue('#123456');
  });

  test('saves a project and lists it in the local library', async ({ page }) => {
    page.once('dialog', dialog => dialog.accept('Launch artwork'));
    await page.locator('#creator-save').click();
    await expect(page.locator('#creator-project-list')).toContainText('Launch artwork');
    const count = await page.evaluate(() => JSON.parse(localStorage.getItem('eus.creatorStudio.projects.v1')).length);
    expect(count).toBe(1);
  });

  test('exports a PNG file', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#creator-export').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/);
  });
});
