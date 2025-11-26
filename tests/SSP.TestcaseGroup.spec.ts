import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder, getTimestamp } from './testUtils';

test.use({ storageState: 'auth.json' });

// Opens the Testcase Groups page.
async function openTestcaseGroupsPage(page: Page): Promise<Page> {
  await page.goto('https://dev.platform-tenant.smartersec.com/tenant_app/testcase-groups');

  const title = page.locator('#searchbar-title');
  await expect(title).toHaveText(/Security Platform \| Testcase Groups/i, {
    timeout: 15000
  });

  return page;
}

// Delete TestcaseGroup row by matching filename
async function deleteTestcaseGroup(page: Page, fileName: string) {
  // Imported table entry does NOT include ".json"
  const expectedRowName = fileName.replace('.json', '');

  const row = page.locator('tr', { hasText: expectedRowName }).first();

  // Wait for row to appear
  await row.waitFor({ state: 'visible', timeout: 20000 });
  await row.scrollIntoViewIfNeeded();

  // Handle native JS confirm dialogs
  page.once('dialog', dialog => dialog.accept());

  // Locate delete button
  const deleteBtn = row.locator('a.btn.btn-danger, button.btn.btn-danger').first();
  await expect(deleteBtn).toBeVisible({ timeout: 10000 });

  await Promise.all([
    deleteBtn.click(),
    page.waitForLoadState('domcontentloaded').catch(() => null)
  ]);

  // Check for HTML modal confirmation
  const modal = page.locator('.modal:visible, [role="dialog"]:visible').first();

  if (await modal.count() > 0) {
    const confirmBtn = modal.getByRole('button', {
      name: /ok|yes|confirm|delete/i
    }).first();

    if (await confirmBtn.count() > 0) {
      await confirmBtn.click();
    } else {
      const fallback = modal.locator('.modal-footer button').first();
      if (await fallback.count() > 0) await fallback.click();
    }
  }

  // Confirm deletion (row disappears)
  await expect(page.locator('tr', { hasText: expectedRowName })).toHaveCount(0, {  timeout: 20000});
}

//  IMPORT valid testcaseGroup

test('Import TestcaseGroup JSON file', async ({ page }) => {
  const testcasePage = await openTestcaseGroupsPage(page);
  const timestamp = getTimestamp();
  const folder = getBrowserFolder(test.info().project.name);

  // *** EXACT FILE NAME YOU REQUESTED ***
  const fileName = 'Automation_RFC_related_Testcases.json';

  // IMPORT
  await test.step('Upload JSON file', async () => {
    await testcasePage.locator('#id_files').setInputFiles(`test-data/Automation_RFC_related_Testcases.json`);
    await testcasePage.getByRole('button', { name: 'Import' }).click();
  });

  // VERIFY SUCCESS
  await test.step('Verify success message', async () => {
  const successMsg = testcasePage.getByText(/TestcaseGroup \(\d+\) successfully imported!/i);
  await expect(successMsg).toBeVisible({ timeout: 15000 });
});

  await testcasePage.screenshot({path: `${folder}/Import TestcaseGroup - ${timestamp}.png`,fullPage: true});

  // DELETE
  await test.step('Delete imported testcase group', async () => {
    await deleteTestcaseGroup(testcasePage, fileName);
  });

  await testcasePage.screenshot({path: `${folder}/Delete TestcaseGroup - ${timestamp}.png`,fullPage: true});
});


//Upload illegal TestcaseGroup JSON
test('Upload illegal TestcaseGroup JSON - expect error', async ({ page }) => {
  const testcasePage = await openTestcaseGroupsPage(page);
  const timestamp = getTimestamp();
  const folder = getBrowserFolder(test.info().project.name);

  const illegalFile = 'Invalide_TestcaseGroup_File.json';  // your illegal JSON file 

  await test.step('Upload illegal JSON file', async () => {
    await testcasePage.locator('#id_files')
      .setInputFiles(`test-data/${illegalFile}`);

    await testcasePage.getByRole('button', { name: 'Import' }).click();
  });

  await test.step('Verify error message', async () => {
    const errorMsg = testcasePage.getByText(
      /File upload failed: Illegal data model 'tenant_app\.testcase' detected\./i
    );

    await expect(errorMsg).toBeVisible({ timeout: 15000 });
  });

  await testcasePage.screenshot({
    path: `${folder}/Illegal Upload TestcaseGroup Error - ${timestamp}.png`,
    fullPage: true
  });
});
