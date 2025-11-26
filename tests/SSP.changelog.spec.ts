
import { test, expect } from '@playwright/test';
import { getBrowserFolder } from './testUtils';

test('Changelog page content is present and correct', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);

  // Navigate to the Changelog page
  await page.goto('https://dev.platform-tenant.smartersec.com/tenant_app/changelog', { waitUntil: 'domcontentloaded' });

   // Validate "Regular tasks" heading
  const regularTasksHeading = page.locator('p:has-text("Regular tasks:")');
  await expect(regularTasksHeading).toBeVisible();
  
  // Validate main paragraph text
  const introParagraph = page.locator('p:has-text("All notable changes to this project")').first();
  await expect(introParagraph).toBeVisible();
  await expect(introParagraph).toContainText(/All notable changes to this project will be documented in this file/i);
  await expect(introParagraph).toContainText(/important technical and visual changes/i);
  await expect(introParagraph).toContainText(/Releases occur on every second Tuesday of a month/i);



  // Validate list items under Regular tasks
  const taskList = page.locator('ul li');
  await expect(taskList).toContainText([
    'Updating dependencies to the newest security-level or functional requirements',
    'Performance and maintainability improvements',
    'Code refactoring'
  ]);

  // Validate support email link
  const supportLink = page.locator('a[href^="mailto:"][href*="support@smartersec.com"]');
  await expect(supportLink).toHaveCount(2);
  await expect(supportLink.first()).toBeVisible();

  // Validate navbar title
  const navbarTitle = page.locator('#searchbar-title');
  await expect(navbarTitle).toBeVisible();
  await expect(navbarTitle).toHaveText(/Security Platform \| Changelog/);

  // Save screenshot for reporting
  await page.screenshot({ path: `${folder}/Changelog-page.png`, fullPage: true });
});
