import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder } from './testUtils';
import { LEGACY_USERNAME, LEGACY_PASSWORD } from './loginHelper';

// Helper: Navigate to Assessment Page before each scenario
async function navigateToAssessment(page: Page) {
  await page.goto("https://dev.platform-tenant.smartersec.com/tenant_app/assessment/", {
    waitUntil: "domcontentloaded"
  });
  await page.getByLabel('Choose a target system:').selectOption('1');
  await page.getByRole('tab', { name: 'Schedule' }).click();
}


// Failed Schedule Missing credentials
test('Failed Schedule execution missing credentials', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);
  await page.getByRole('button', { name: 'Schedule' }).click();
  await expect(page.locator('#error-system-assessment-error'))
    .toContainText('Missing username.Missing password.');
  await page.screenshot({ path: `${folder}/schedule-missing-credentials.png`, fullPage: true });
});

// 2. Failed Schedule due to no testcase selected
test('Failed Schedule execution missing testcase selection', async ({ page}) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);
  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.getByRole('button', { name: 'Schedule' }).click();
  await expect(page.locator('#error-system-assessment-error'))
    .toContainText('Please select testcases!');
  await page.screenshot({ path: `${folder}/schedule-missing-testcases.png`, fullPage: true });
});

// 3. Failed Schedule due to invalid credentials
test('Failed Schedule due to Invalid credentials', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  await page.getByRole('textbox', { name: 'Username' }).fill('Username');
  await page.getByRole('textbox', { name: 'Password' }).fill('Password');
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByRole('checkbox', { name: '[TC-165]: Normalization for' }).check();
  await page.getByRole('button', { name: 'Schedule' }).click();

  await expect(page.locator('#error-system-assessment-error'))
    .toContainText('Failed to logon user. Please check your credentials.');

  await page.screenshot({ path: `${folder}/schedule-invalid-credentials.png`, fullPage: true });
});

// 4. Successful Schedule execution
test('Successful Schedule execution', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByRole('checkbox', { name: '[TC-165]: Normalization for' }).check();
  await page.getByRole('button', { name: 'Schedule' }).click();

  await expect(page.locator('#error-system-assessment-success'))
    .toContainText('Scan successfully scheduled!');

  await page.screenshot({ path: `${folder}/schedule-success.png`, fullPage: true });
});

// 5. Failed Schedule due to invalid days input
test('Failed Schedule execution with invalid days', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByRole('checkbox', { name: '[TC-165]: Normalization for' }).check();

  // Enter invalid schedule values
 await page.locator('#daily_days_text').fill('*');

   await page.getByRole('button', { name: 'Schedule' }).click();

  await expect(page.locator('#error-system-assessment-error'))
    .toContainText("The value: '*' of the field: 'day(s)' is not a valid input for the datatype 'integer'.");

  await page.screenshot({ path: `${folder}/schedule-invalid-days.png`, fullPage: true });
});

// 6. Failed Schedule due to invalid end date 
test('Failed Schedule execution due to invalide end date', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByRole('checkbox', { name: '[TC-165]: Normalization for' }).check();
  // Enter invalid schedule date/time values: compute dynamic times so test is robust
  // Start = now + 60 minutes, End = Start - 30 minutes (both in future, end earlier than start)
  const pad = (n: number) => n.toString().padStart(2, '0');
  const toInputFormat = (d: Date) => {
    // Format: YYYY-MM-DDTHH:MM (suitable for input value)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const toDisplayFormat = (d: Date) => {
    // Format displayed in UI: "YYYY-MM-DD HH:MM"
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const now = new Date();
  const startDT = new Date(now.getTime() + 60 * 60000); // now + 60 minutes
  const endDT = new Date(startDT.getTime() - 30 * 60000); // start - 30 minutes

  const startValue = toInputFormat(startDT);
  const endValue = toInputFormat(endDT);
  const expectedEndDisplay = toDisplayFormat(endDT);

  await page.fill('#start_datetimepicker', startValue);
  // set end input and fire input/change so app picks it up
  await page.evaluate(({ selector, value }: { selector: string; value: string }) => {
    const el = document.querySelector(selector) as HTMLInputElement | null;
    if (el) {
      el.removeAttribute('min');
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, { selector: '#end_datetimepicker', value: endValue });

  await page.getByRole('button', { name: 'Schedule' }).click();

  // More robust assertions: ensure the error is visible, contains a generic keyword and the offending datetime
  await expect(page.locator('#error-system-assessment-error')).toBeVisible();
  const errorLoc = page.locator('#error-system-assessment-error');
  await expect(errorLoc).toContainText(/ending/i);
  // The UI renders the datetime as "YYYY-MM-DD HH:MM" (space, not 'T') so check for that substring
  await expect(errorLoc).toContainText(expectedEndDisplay);

  await page.screenshot({ path: `${folder}/schedule-invalid-enddatetimes-2.png`, fullPage: true });
});

// 7. Failed Schedule when scheduling the same scan twice (duplicate)
test('Failed Schedule execution when scheduling duplicate scan', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  // login and select testcase
  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByRole('checkbox', { name: '[TC-165]: Normalization for' }).check();

  // compute stable future schedule: start = now + 120min, end = start + 60min
  const pad = (n: number) => n.toString().padStart(2, '0');
  const toInputFormat = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const now = new Date();
  const startDT = new Date(now.getTime() + 120 * 60000);
  const endDT = new Date(startDT.getTime() + 60 * 60000);
  const startValue = toInputFormat(startDT);
  const endValue = toInputFormat(endDT);

  await page.fill('#start_datetimepicker', startValue);
  await page.evaluate(({ selector, value }: { selector: string; value: string }) => {
    const el = document.querySelector(selector) as HTMLInputElement | null;
    if (el) {
      el.removeAttribute('min');
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, { selector: '#end_datetimepicker', value: endValue });

  // ensure days value exists
  try { await page.fill('#daily_days_text', '1'); } catch (e) { /* ignore if not present */ }

  // First schedule should succeed
  await page.getByRole('button', { name: 'Schedule' }).click();
  await expect(page.locator('#error-system-assessment-success')).toContainText('Scan successfully scheduled!');
  await page.screenshot({ path: `${folder}/schedule-first-success.png`, fullPage: true });

  // Try scheduling the same configuration again
  await page.getByRole('button', { name: 'Schedule' }).click();
  const err = page.locator('#error-system-assessment-error');
  await expect(err).toBeVisible();
  await expect(err).toContainText('Scan schedule with this configuration already exists!');
  await page.screenshot({ path: `${folder}/schedule-duplicate-error.png`, fullPage: true });
});

// 8. composite missing fields - missing credentials, missing testcase selection, missing start date and blank days
test('Failed Schedule execution with multiple missing fields', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  // Intentionally leave username/password blank
  // Do not select any testcase
  // Ensure start datetime is blank and days field is blank
  // explicitly clear client, username and password fields to reproduce composite missing-field error
  try {
    await page.getByRole('textbox', { name: 'Client' }).fill('');
  } catch (e) {
    // ignore if client field not present
  }
  try {
    await page.getByRole('textbox', { name: 'Username' }).fill('');
    await page.getByRole('textbox', { name: 'Password' }).fill('');
  } catch (e) {
    // ignore if not present
  }

  await page.fill('#start_datetimepicker', '');
  // Clear days field (if present)
  try {
    await page.fill('#daily_days_text', '');
  } catch (e) {
    // ignore if the field is not present for the chosen frequency
  }

  await page.getByRole('button', { name: 'Schedule' }).click();

  const err = page.locator('#error-system-assessment-error');
  await expect(err).toBeVisible();
  await expect(err).toContainText("Client is required.");
  await expect(err).toContainText('Missing username.');
  await expect(err).toContainText('Missing password.');
  await expect(err).toContainText('Missing starting datetime.');
  await expect(err).toContainText("day(s) is required.");

  await page.screenshot({ path: `${folder}/schedule-multiple-missing-fields.png`, fullPage: true });
});


