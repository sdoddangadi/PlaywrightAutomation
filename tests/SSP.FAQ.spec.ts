import { test, expect } from '@playwright/test';
import { getBrowserFolder } from './testUtils';

// This test assumes the project is configured to reuse a saved storage state
// (e.g. `auth-chromium.json`) so it will run with an authenticated session.
test('FAQ page content is present and correct', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);

  await page.goto('https://dev.platform-tenant.smartersec.com/tenant_app/faq', { waitUntil: 'domcontentloaded' });

  // Expand every accordion panel if it's not already expanded so we can validate content
  const buttons = page.locator('.accordion-button');
  const btnCount = await buttons.count();
  for (let i = 0; i < btnCount; i++) {
    const btn = buttons.nth(i);
    const expanded = await btn.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await btn.click();
    }
    // small wait to let collapse animation finish (if any)
    await page.waitForTimeout(100);
  }

  // Top navbar title
  const title = page.locator('#searchbar-title');
  await expect(title).toBeVisible();
  await expect(title).toHaveText(/Security Platform \| FAQ/);

  // Intro paragraph contains expected phrase
  const intro = page.locator('#content .container-fluid p').first();
  await expect(intro).toBeVisible();
  await expect(intro).toContainText(/zero-footprint solution to analyze business-critical IT-infrastructure/i);
  await expect(intro).toContainText(/designed with the focus on SAP landscapes/i);

  // Check first accordion question and body are present
  const firstQuestion = page.locator('#accordion_0 .accordion-button');
  await expect(firstQuestion).toBeVisible();
  await expect(firstQuestion).toContainText(/What options do I have to run one-time or schedule recurring scans\?/i);

  const firstBody = page.locator('#collapse_0 .accordion-body');
  await expect(firstBody).toBeVisible();
  await expect(firstBody).toContainText(/Scans can be scheduled or executed at any time during the licensed period/i);
  await expect(firstBody).toContainText(/SAP Security Notes must be checked at least on every second Tuesday of a month/i);
  await expect(firstBody).toContainText(/Checks can be freely scheduled and repeated/i);
  //await expect(firstBody).toContainText(/Scans can be scheduled or executed at any time during the licensed period for the licensed systems. Some security checks in the area of log analysis are recommended to be ran more often than checks for static configurations. Usually we evaluate the need and recurrence periods individually for every customer. Checks can be freely scheduled and repeated. Example: SAP Security Notes must be checked at least on every second Tuesday of a month to be aligned with the SAP Security Patch-Day./i);

  // Support email link exists specifically in the support accordion (collapse_2)
  const supportLink = page.locator('#collapse_2 a[href^="mailto:"][href*="support@smartersec.com"]');
  // Expect exactly one support link in this panel and that it's visible
  await expect(supportLink).toHaveCount(1);
  await expect(supportLink.first()).toBeVisible();

  // Validate other accordion entries (presence of key phrases / list items)
  const body1 = page.locator('#collapse_1 .accordion-body');
  await expect(body1).toContainText(/pseudonymized/i);
  await expect(body1).toContainText(/Customers can permanently delete configurations, or data at any time/i);

  const body2 = page.locator('#collapse_2 .accordion-body');
  await expect(body2).toContainText(/support@smartersec.com/);
  await expect(body2).toContainText(/8:00 CET\/CEST/);

  // Accordion 3: installation scenarios - check list items
  const body3 = page.locator('#collapse_3 .accordion-body');
  await expect(body3).toContainText(/Point-to-Point Connection\/VPN Tunnel/i);
  await expect(body3).toContainText(/Deploy on Remote Server/i);
  await expect(body3).toContainText(/Install on Local Computer/i);

  // Accordion 4: requirements and ports mention
  const body4 = page.locator('#collapse_4 .accordion-body');
  await expect(body4).toContainText(/Setup network connectivity/i);
  await expect(body4).toContainText(/ports 32\*\*/i);
  await expect(body4).toContainText(/Product Release Version, System ID, Instance Number, Client Number, Application Server \(Host\/IP\), Message Server, and Router\(s\)/i);
  // check support mailto links inside accordion 4 (License and Role request links)
  const supportLinks4 = page.locator('#collapse_4 a[href^="mailto:"][href*="support@smartersec.com"]');
  await expect(supportLinks4).toHaveCount(2);

  // Save screenshot for debugging/reporting
  await page.screenshot({ path: `${folder}/FAQ-page.png`, fullPage: true });
});