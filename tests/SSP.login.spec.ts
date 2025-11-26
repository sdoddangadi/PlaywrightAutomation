// tests/SSP.login.spec.ts
import { test, expect } from '@playwright/test';
import { fillLoginForm, LOGIN_URL } from './loginHelper';
import { getBrowserFolder } from './testUtils';

  //Senario1 - Login fails due to invalid credentials//
  test('Login fails with incorrect username or password', async ({ page }) => {
    // Browser-specific screenshot folder
   //const browserFolder = `${browserFolder(testInfo.project.name)}/${testInfo.title.replace(/\s+/g, '_')}`;
  const folder = getBrowserFolder(test.info().project.name);
    await page.goto(LOGIN_URL);
    await fillLoginForm(page, 'Username', 'Password');

    const errorBox = page.locator('#data-box');
    await expect(errorBox).toBeVisible({ timeout: 5000 });
    await expect(errorBox).toContainText('The username or password is not correct');

  // Save screenshot under browser folder
  await page.screenshot({ path: `${folder}/schedule-missing-credentials.png`, fullPage: true });
  });

  //Senario2 - Login fails due to missing Two-Factor Authentication token//
  test('Login fails due to missing Two-Factor Authentication token', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);

    await page.goto(LOGIN_URL);
    await fillLoginForm(page, process.env.VALID_USERNAME!, process.env.VALID_PASSWORD!);

    const errorBox = page.locator('#data-box');
    await expect(errorBox).toContainText('Invalid or missing Two-Factor-Authentication Token.');

  await page.screenshot({ path: `${folder}/schedule-missing-credentials.png`, fullPage: true });
  });

