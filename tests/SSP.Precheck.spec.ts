import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder } from './testUtils';
import { LEGACY_USERNAME, LEGACY_PASSWORD } from './loginHelper';

test.use({ storageState: 'auth.json' }); // reuse saved session

// Helpers 
async function openPrecheckTab(page: Page): Promise<Page> {
  await page.goto('https://global-platform.smartersec.com/global_app/global-accounts');

  const devLink = page.getByRole('link', { name: /DEV Subaccount ID:/i });
  await devLink.waitFor({ state: 'visible', timeout: 15000 });
  await devLink.scrollIntoViewIfNeeded();

  const [precheckPage] = await Promise.all([
    page.context().waitForEvent('page'),
    devLink.click()
  ]);

  await precheckPage.waitForLoadState('domcontentloaded');
  await precheckPage.getByLabel('Choose a target system:').selectOption('1');
  await precheckPage.getByRole('tab', { name: 'Pre-Checks' }).click();

  return precheckPage;
}

// (moved to tests/testUtils.ts)

async function checkCheckbox(page: Page, name: string) {
  const checkbox = page.getByRole('checkbox', { name });
  await checkbox.waitFor({ state: 'attached' });
  await checkbox.scrollIntoViewIfNeeded();
  if (!(await checkbox.isChecked())) {
    await checkbox.check(); // Playwright handles the click & event
  }
  await expect(checkbox).toBeChecked({ timeout: 5000 });
}

// Manual credentials
test('Pre-checks with manual credentials', async ({ page, browserName }) => {
  const precheckPage = await openPrecheckTab(page);
  const folder = getBrowserFolder(test.info().project.name);

  await precheckPage.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await precheckPage.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);

  await precheckPage.locator('a', { hasText: 'Code Security' }).click();
  await checkCheckbox(precheckPage, '[TC-179]: External debugging');

  await precheckPage.getByRole('button', { name: 'Test' }).click();
  await expect(precheckPage.locator('#error-system-assessment-success'))
    .toContainText('The target passed all pre-checks!');
  await precheckPage.screenshot({ path: `${folder}/precheck-success.png`, fullPage: true });
});

//Invalid manual credentials 
test('Pre-checks with invalid manual credentials', async ({ page, browserName }) => {
  const precheckPage = await openPrecheckTab(page);
  const folder = getBrowserFolder(test.info().project.name);

  await precheckPage.getByRole('textbox', { name: 'Username' }).fill('Username');
  await precheckPage.getByRole('textbox', { name: 'Password' }).fill('Password');

  await precheckPage.locator('a', { hasText: 'Code Security' }).click();
  await checkCheckbox(precheckPage, '[TC-179]: External debugging');

  await precheckPage.getByRole('button', { name: 'Test' }).click();
  await expect(precheckPage.locator('#error-system-assessment-error'))
    .toContainText('Failed to logon user. Please check your credentials.');
  await precheckPage.screenshot({ path: `${folder}/precheck-Failure-manual.png`, fullPage: true });
});

// Stored credentials failure 
test('Pre-checks with stored credentials failure', async ({ page, browserName }) => {
  const precheckPage = await openPrecheckTab(page);
  const folder = getBrowserFolder(test.info().project.name);

  await checkCheckbox(precheckPage, 'Use authorized and trusted');
  await precheckPage.locator('#shared-credentials').selectOption('1');

  await precheckPage.getByRole('button', { name: 'Test' }).click();
  await expect(precheckPage.locator('#error-system-assessment-error'))
    .toContainText('Failed to logon user. Please check your credentials.');
  await precheckPage.screenshot({ path: `${folder}/precheck-failure-storedCredentials.png`, fullPage: true });
});

// Stored credentials success 
test('Pre-checks with stored credentials success', async ({ page, browserName }) => {
  const precheckPage = await openPrecheckTab(page);
  const folder = getBrowserFolder(test.info().project.name);

  await checkCheckbox(precheckPage, 'Use authorized and trusted');
  await precheckPage.locator('#shared-credentials').selectOption('6');

  await precheckPage.getByRole('button', { name: 'Test' }).click();
  await expect(precheckPage.locator('#error-system-assessment-success'))
    .toContainText('The target passed all pre-checks!');
  await precheckPage.screenshot({ path: `${folder}/precheck-success.png`, fullPage: true });
});
