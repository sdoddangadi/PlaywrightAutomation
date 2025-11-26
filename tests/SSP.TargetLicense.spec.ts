import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder, getTimestamp } from './testUtils';

test.use({ storageState: 'auth.json' }); // reuse saved login session

//Opens the Target Licenses page from Global Platform dashboard. Returns the license page (works in all browsers).
async function openTargetLicensesPage(page: Page): Promise<Page> {
  await page.goto('https://global-platform.smartersec.com/global_app/');

  // Works in Chromium, Edge, and Firefox (popup or new tab)
  const [devPage] = await Promise.all([
    page.context().waitForEvent('page'),
    page.getByRole('link', { name: /DEV Subaccount ID:/i }).click(),
  ]);

  await devPage.getByRole('link', { name: 'Settings' }).click();
  const [licensePage] = await Promise.all([
    devPage.context().waitForEvent('page'),
    devPage.getByRole('link', { name: 'Target Licenses' }).click(),
  ]);

  return licensePage;
}

// Helper: delete uploaded license by description with fallbacks
async function deleteUploadedLicense(licensePage: Page, description: string) {
  const row = licensePage.locator('tr', { hasText: description }).first();
  await row.waitFor({ state: 'visible', timeout: 20000 });
  await row.scrollIntoViewIfNeeded();

  // Accept native dialog if present
  licensePage.once('dialog', async dialog => await dialog.accept());

  // Try delete button inside the row first
  const deleteInRow = row.locator('a.btn.btn-danger, button.btn.btn-danger').first();
  if (await deleteInRow.count() > 0) {
    // Click and allow for possible navigation or async processing
    await Promise.all([
      deleteInRow.click(),
      // navigation may occur; ignore errors
      licensePage.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null),
    ]);
  } else {
    // Fallback: select the row then click global delete control
    await row.click();
    const globalDelete = licensePage.locator('#delete-target-btn, a#delete-target-btn, button#delete-target-btn').first();
    if (await globalDelete.count() > 0) {
      await globalDelete.click();
    } else {
      const toolbarDelete = licensePage.locator('.toolbar a.btn-danger, .toolbar button.btn-danger').first();
      if (await toolbarDelete.count() > 0) await toolbarDelete.click();
    }
  }

  // If an HTML modal confirmation is used, click its confirm button
  const modal = licensePage.locator('.modal:visible, [role="dialog"]:visible').first();
  if (await modal.count() > 0) {
    const confirmBtn = modal.getByRole('button', { name: /ok|yes|confirm|delete/i }).first();
    if (await confirmBtn.count() > 0) {
      await confirmBtn.click();
    } else {
      const footerBtn = modal.locator('.modal-footer button').first();
      if (await footerBtn.count() > 0) await footerBtn.click();
    }
  }

  // Wait for the row to be removed; allow extra time for server processing
  try {
    await expect(row).toHaveCount(0, { timeout: 30000 });
  } catch (err) {
    // If page navigated or row locator detached in a different context, retry against page
    await licensePage.waitForLoadState('domcontentloaded', { timeout: 20000 }).catch(() => null);
    await expect(licensePage.locator('tr', { hasText: description })).toHaveCount(0, { timeout: 30000 });
  }
}

  //Upload valid license file successfully
  test('Upload valid license file successfully', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
    const timestamp = getTimestamp();
    const folder = getBrowserFolder(test.info().project.name);
    const description = `Valid License Upload - ${timestamp}`;

    await test.step('Upload valid license file', async () => {
      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/Valid_License.lic');
      await licensePage.locator('#id_description')
        .fill(description);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });

    await test.step('Verify success message', async () => {
      const successMsg = licensePage.getByText('License successfully imported!', { exact: false });
      await expect(successMsg).toBeVisible({ timeout: 10000 });
    });

  await licensePage.screenshot({ path: `${folder}/Upload valid license file successfully.png`, fullPage: true });

    await test.step('Delete uploaded license', async () => {
      await deleteUploadedLicense(licensePage, description);
    });
  });

  // Upload invalid/expired license shows failure
  test('Upload invalid/expired license shows failure', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
    const timestamp = getTimestamp();
  const folder = getBrowserFolder(test.info().project.name);

    await test.step('Upload invalid license file', async () => {
      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/Expired_License.lic');
      await licensePage.locator('#id_description')
        .fill(`Expired License Upload - ${timestamp}`);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });

    await test.step('Verify failure message', async () => {
      const errorMsg = licensePage.locator('#error-system-');
      await expect(errorMsg).toContainText('File upload failed: License no longer valid.');
    });
  await licensePage.screenshot({ path: `${folder}/invalid-license-upload.png`, fullPage: true });
    
  });

  //  Upload old format license file
  test('Upload old format license shows failure', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
    const timestamp = getTimestamp();
    const folder = getBrowserFolder(test.info().project.name);
    const descriptionOld = `Old format License Upload - ${timestamp}`;

    await test.step('Upload old format license file', async () => {
      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/old_formate.lic');
      await licensePage.locator('#id_description')
        .fill(descriptionOld);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });

    await test.step('Verify success message', async () => {
      const successMsg = licensePage.getByText('License successfully imported!', { exact: false });
      await expect(successMsg).toBeVisible({ timeout: 10000 });
    });

  await licensePage.screenshot({ path: `${folder}/old-license-upload.png`, fullPage: true });

    await test.step('Delete uploaded old-format license', async () => {
      await deleteUploadedLicense(licensePage, descriptionOld);
    });
    
  });

  //  Upload valid future license file successfully
  test('Upload valid future license file shows success', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
    const timestamp = getTimestamp();
    const folder = getBrowserFolder(test.info().project.name);
    const descriptionFuture = `Future Valid License Upload - ${timestamp}`;

    await test.step('Upload future license file', async () => {
      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/Valid_from_2026.lic');
      await licensePage.locator('#id_description')
        .fill(descriptionFuture);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });

    await test.step('Verify success message', async () => {
      const successMsg = licensePage.getByText('License successfully imported!', { exact: false });
      await expect(successMsg).toBeVisible({ timeout: 10000 });
    });

  await licensePage.screenshot({ path: `${folder}/validfuture-license-upload.png`, fullPage: true });

    await test.step('Delete uploaded future license', async () => {
      await deleteUploadedLicense(licensePage, descriptionFuture);
    });
    
  });

  // Upload same license file twice (should fail)
  test('Upload same file twice', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
  const folder = getBrowserFolder(test.info().project.name);

    await test.step('Upload same license file twice', async () => {
      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/Valid_from_2026.lic');
      await licensePage.locator('#id_description')
        .fill(`Future Valid License Upload`);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });

    await test.step('Verify failure message', async () => {
      const errorMsg = licensePage.locator('#error-system-');
      await expect(errorMsg).toContainText('License with this Description already exists.');
    });
  await licensePage.screenshot({ path: `${folder}/license-withSameDescription.png`, fullPage: true });
    
  });

  // Upload non .lic file
  test('Attempt to upload a non-.lic file', async ({ page }) => {
    const licensePage = await openTargetLicensesPage(page);
    const timestamp = getTimestamp();
  const folder = getBrowserFolder(test.info().project.name);

    await test.step('Attempt to upload a non-.lic file', async () => {
      // Attach dialog handler before triggering it
      page.once('dialog', async dialog => {
        expect(dialog.message()).toContain('The file has not the appropriate type');
        await dialog.dismiss();
      });

      await licensePage.getByRole('button', { name: 'Choose File' })
        .setInputFiles('test-data/InvalidFile.txt');
      await licensePage.locator('#id_description')
        .fill(`Invalid File Type Test - ${timestamp}`);
      await licensePage.getByRole('button', { name: 'Upload License' }).click();
    });
  await licensePage.screenshot({ path: `${folder}/license-invalidFileType.png`, fullPage: true });
    
  });
