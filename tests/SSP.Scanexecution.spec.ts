/// <reference types="@playwright/test" />

import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder } from './testUtils';
import { LEGACY_USERNAME, LEGACY_PASSWORD } from './loginHelper';

// Increase default per-test timeout in this file because some flows open a results popup
// and the page may need extra time to load (network calls, server processing).
test.setTimeout(120000);

// Helper: Navigate to Assessment Page before each scenario

async function navigateToAssessment(page: Page) {
  await page.goto("https://dev.platform-tenant.smartersec.com/tenant_app/assessment/", {
    waitUntil: "domcontentloaded"
  });
}


//Failed Scan without any data
test('Failed Scan execution without credentials', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  await page.getByLabel('Choose a target system:').selectOption('1');
  await page.getByRole('button', { name: 'Scan' }).click();

  await expect(page.locator('#error-system-assessment-error'))
    .toContainText('Missing username.Missing password.');

  await page.screenshot({path: `${folder}/missing-credentials.png`,fullPage: true});
});

//Failed Scan due to no testcase selected
test('Failed Scan execution missing testcase selection', async ({ page}) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);
  await page.getByLabel('Choose a target system:').selectOption('1');
  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);
  await page.getByRole('button', { name: 'Scan' }).click();
  await expect(page.locator('#error-system-assessment-error')).toContainText('Please select testcases!');
  await page.screenshot({path: `${folder}/missing-testcases-selection.png`,fullPage: true});
});


//Failed Scan due to invalid credentials
test('Failed Scan due to Invalid credentials', async ({ page,}) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  // Enter invalid credentials
  await page.getByLabel('Choose a target system:').selectOption('1');
  await page.getByRole('textbox', { name: 'Username' }).fill('Username');
  await page.getByRole('textbox', { name: 'Password' }).fill('password');
  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByText('Code Inspection (SCI) Code', { exact: false }).click();
  await page.getByRole('checkbox', { name: '[TC-220]: Custom code' }).check();

  // Open popup: wait for popup and click in parallel (more robust)
  const [resultPage] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Scan' }).click(),
  ]);

  // Guard: sometimes the app may close the popup quickly (server redirect or client-side close).
  // Detect early closure and save a screenshot to help debug.
  if (resultPage.isClosed && resultPage.isClosed()) {
    await page.screenshot({ path: `${folder}/resultPage-closed-before-load.png`, fullPage: true }).catch(() => null);
    throw new Error('resultPage was closed before it could load');
  }

  try {
  // Wait until the new tab loads completely (DOMContentLoaded -> load -> networkidle) then evaluate readiness
  await resultPage.waitForLoadState('domcontentloaded');
  await resultPage.waitForLoadState('load', { timeout: 60000 });
  await resultPage.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => null);
  // Small evaluation to assert the page is ready and expose minimal diagnostics
  const resultPageState = await resultPage.evaluate(() => ({ readyState: document.readyState, rows: document.querySelectorAll('tr').length }));
  console.log('resultPage ready state:', resultPageState);
  await resultPage.waitForSelector('p#searchbar-title.navbar-brand.m-2.text-wrap', { state: 'visible', timeout: 60000 });

    // Validate the failure alert
    const alert = resultPage.locator('div.mb-1.alert.alert-danger[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Assessment failed');
    await expect(alert).toContainText('Failed to logon user. Please check your credentials.');

    // Take screenshot
    await resultPage.screenshot({ path: `${folder}/failed_scan.png`, fullPage: true });
  } catch (err) {
    // Save debug artifacts to help diagnosis
    await resultPage.screenshot({ path: `${folder}/failed_scan_error.png`, fullPage: true }).catch(() => null);
    const html = await resultPage.content().catch(() => '');
    console.error('Debug: resultPage HTML snippet:', html.slice(0, 2000));
    throw err;
  }
});



test('Successful Scan execution', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  await navigateToAssessment(page);

  // Select system & enter valid credentials
  await page.getByLabel('Choose a target system:').selectOption('1');
  await page.getByRole('textbox', { name: 'Username' }).fill(LEGACY_USERNAME!);
  await page.getByRole('textbox', { name: 'Password' }).fill(LEGACY_PASSWORD!);

  await page.locator('a', { hasText: 'Code Security' }).click();
  await page.getByText('Code Inspection (SCI) Code', { exact: false }).click();
  await page.getByRole('checkbox', { name: '[TC-220]: Custom code' }).check();

  // Open popup (results page) and click in parallel
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Scan' }).click(),
  ]);

  // Guard against an immediately-closed popup which would make subsequent evaluate/content calls fail
  if (popup.isClosed && popup.isClosed()) {
    await page.screenshot({ path: `${folder}/popup-closed-before-load.png`, fullPage: true }).catch(() => null);
    throw new Error('popup was closed before it could load');
  }

  try {
  // Wait until the new tab loads completely (DOMContentLoaded -> load -> networkidle) then evaluate readiness
  await popup.waitForLoadState('domcontentloaded');
  await popup.waitForLoadState('load', { timeout: 60000 });
  await popup.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => null);
  const popupState = await popup.evaluate(() => ({ readyState: document.readyState, rows: document.querySelectorAll('tr').length }));
  console.log('popup ready state:', popupState);

  // Wait for the Results header - ensures the page fully loaded
  const resultsHeader = popup.locator('p#searchbar-title', { hasText: 'Security Platform | Results' });
  await resultsHeader.waitFor({ state: 'visible', timeout: 60000 });

  // Wait for "History data selection." input to load (your expected element)
  const historyInput = popup.getByLabel('History data selection.');
  await historyInput.waitFor({ state: 'visible', timeout: 60000 });

    // Optional: Verify expected default value
    await expect(historyInput).toHaveValue(/^[0-9]+$/);

    // Take screenshot after everything is visible
    await popup.screenshot({ path: `${folder}/successful-scan.png`, fullPage: true });
  } catch (err) {
    await popup.screenshot({ path: `${folder}/successful-scan-error.png`, fullPage: true }).catch(() => null);
    const html = await popup.content().catch(() => '');
    console.error('Debug: popup HTML snippet:', html.slice(0, 2000));
    throw err;
  }
});
