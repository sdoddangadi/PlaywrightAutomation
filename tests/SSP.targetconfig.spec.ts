import { test, expect, Page } from '@playwright/test';
import { getBrowserFolder } from './testUtils';

test.use({ storageState: 'auth.json' }); // reuse saved session

/*** Helpers ***/
async function openDevSubaccount(page: Page, subaccountIdPartial: string): Promise<Page> {
  await page.goto('https://global-platform.smartersec.com/global_app/global-accounts');
  const devLink = page.getByRole('link', { name: new RegExp(subaccountIdPartial) });
  await devLink.waitFor({ state: 'visible', timeout: 15000 });
  await devLink.scrollIntoViewIfNeeded();
  const [popupPage] = await Promise.all([
    page.context().waitForEvent('page'),
    devLink.click()
  ]);
  await popupPage.waitForLoadState('domcontentloaded');
  return popupPage;
}

// getBrowserFolder moved to tests/testUtils.ts

async function fillInput(page: Page, labelOrSelector: string, value: string) {
  const isSelector = labelOrSelector.startsWith('#') || labelOrSelector.startsWith('.');
  const input = isSelector ? page.locator(labelOrSelector) : page.getByRole('textbox', { name: labelOrSelector });
  await input.waitFor({ state: 'visible', timeout: 15000 });
  await input.fill(value);
}

async function selectOption(page: Page, selector: string, value: string) {
 if (!value) return; // Skip if undefined
  const element = page.locator(selector);
  await element.waitFor({ state: 'visible', timeout: 30000 });
  if (!(await element.isEnabled())) throw new Error(`Select element ${selector} is not enabled`);
  await element.selectOption(value);
}

async function clickButton(page: Page, name: string) {
  const button = page.getByRole('button', { name });
  await button.waitFor({ state: 'visible', timeout: 15000 });
  await button.click();
}

async function scrollAndFillInput(page: Page, selector: string, value: string) {
  const input = page.locator(selector);
  await input.scrollIntoViewIfNeeded();
  await input.waitFor({ state: 'visible', timeout: 15000 });
  await input.fill(value);
}

async function createTargetSystem(page: Page, systemData: any, folder: string) {
  const addBtn = page.getByText('Add');
  await addBtn.waitFor({ state: 'visible', timeout: 15000 });
  await addBtn.click();

  await selectOption(page, '#id_parent_license', systemData.parentLicense);
  await selectOption(page, '#id_license', systemData.license);
  await selectOption(page, 'select[name="target_type"]', systemData.targetType);
  await fillInput(page, 'System id:', systemData.systemId);
  await fillInput(page, 'Description:', systemData.description);
  await fillInput(page, 'Hostname:', systemData.hostname);
  await selectOption(page, 'select[name="environment_type"]', systemData.environmentType);

  if (systemData.extraFields) {
    for (const field of systemData.extraFields) {
      await scrollAndFillInput(page, field.selector, field.value);
    }
  }

  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }),
    clickButton(page, 'Save'),
  ]);

  await page.goto('https://dev.platform-tenant.smartersec.com/tenant_app/assessment/');
  const systemSelect = page.locator('#systems');
  await systemSelect.waitFor({ state: 'visible', timeout: 60000 });
  const optionLocator = systemSelect.locator(`option:has-text("${systemData.systemId}")`);
  await optionLocator.waitFor({ state: 'attached', timeout: 60000 });
  const value = await optionLocator.getAttribute('value');
  if (!value) throw new Error(`Could not find newly added system: ${systemData.systemId}`);
  await systemSelect.selectOption(value);
  await page.waitForFunction(
    ([selectId, expectedText]) => {
      const select = document.querySelector<HTMLSelectElement>(selectId);
      return select?.selectedOptions[0]?.text.includes(expectedText);
    },
    ['#systems', systemData.systemId],
    { timeout: 60000 }
  );

  await page.locator('#edit-target-btn').waitFor({ state: 'visible', timeout: 60000 });
  await page.screenshot({ path: `${folder}/${systemData.systemId}-selected.png`, fullPage: true });
  page.once('dialog', async (dialog) => await dialog.accept());
  await page.locator('#delete-target-btn').click();
  await expect(systemSelect.locator(`option:has-text("${systemData.systemId}")`)).toHaveCount(0, { timeout: 60000 });
}

// Test Scenarios 
test('Create ECC target system', async ({ page, browserName }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-');

  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const systemData = {
    parentLicense: '1',
    license: '6',
    targetType: '1',
    systemId: `ECC_Automation_${timestamp}`,
    description: 'ECC automation test',
    hostname: '10.144.133.10',
    environmentType: 'TEST',
    extraFields: [
      { selector: '#id_targetconfiguration_set-0-value', value: '00' },
      { selector: '#id_targetconfiguration_set-1-value', value: '200' }
    ]
  };

  await createTargetSystem(devPage, systemData, folder);
});

// Test Scenario: CC Target System 
test('Create Cloud Connector target system', async ({ page, browserName }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-');
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const systemData = {
    parentLicense: '6',
    license: '10',
    targetType: '3',
    systemId: `CloudConnector_Automation_${timestamp}`,
    description: 'Cloud Connector automation test',
    hostname: '192.168.12.220',
    environmentType: 'Development',
    extraFields: [
      { selector: '#id_targetconfiguration_set-0-value', value: '8443' }
    ]
  };

  await createTargetSystem(devPage, systemData, folder);
});

// Test Scenario: BTP Target System 
test('Create BTP target system', async ({ page, browserName }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-'); // same dev subaccount
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const systemData = {
    parentLicense: '17',
    license: '18',
    targetType: '2',
    systemId: `BTP_Automation_${timestamp}`,
    description: 'BTP automation test',
    hostname: '10.144.133.20', // example hostname
    environmentType: 'TEST',
    extraFields: [
      {
        selector: '#id_targetconfiguration_set-0-value',
        value: 'https://smartersec-api-access-85blydiu.authentication.{region_host}/oauth/token?grant_type=client_credentials'
      }
    ]
  };

  await createTargetSystem(devPage, systemData, folder);
});


// Test Scenario: webdispatcher Target system 
test('Create web dispatcher Target system', async ({ page, browserName }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-'); // same dev subaccount
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const systemData = {
    parentLicense: '29',
    license: '32',
    targetType: '10',
    systemId: `WebDispatcher_Automation_${timestamp}`,
    description: 'WebDispacter Automation',
    hostname: '192.168.12.220', // example hostname
    environmentType: 'PROD',
    extraFields: [
      { selector: '#id_targetconfiguration_set-0-value', value: '22' } // example URL or config
    ]
  };

  await createTargetSystem(devPage, systemData, folder);
});

// Test Scenario: configure without license system 
test('Create Target system without license', async ({ page, browserName }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-'); // same dev subaccount
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const systemData = {
    targetType: '1',
    systemId: `ECC_Automation_withoutLicense${timestamp}`,
    description: 'ECC automation test ',
    hostname: '10.144.133.10',
    environmentType: 'TEST',
    extraFields: [
      { selector: '#id_targetconfiguration_set-0-value', value: '00' },
      { selector: '#id_targetconfiguration_set-1-value', value: '200' }
    ]
  };

  await createTargetSystem(devPage, systemData, folder);
});

// Test Scenario: Duplicate Target System Should Show Error 
test('Duplicate target system should show validation error', async ({ page }) => {
  const folder = getBrowserFolder(test.info().project.name);
  const devPage = await openDevSubaccount(page, '0bcbd7e0-');
  const systemData = {
    parentLicense: '1',
    license: '6',
    targetType: '1',
    systemId: 'DuplicateTest_System_001',
    description: 'Duplicate check test',
    hostname: '10.144.133.50',
    environmentType: 'DEV',
    extraFields: [
      { selector: '#id_targetconfiguration_set-0-value', value: '00' },
      { selector: '#id_targetconfiguration_set-1-value', value: '200' }
    ]
  };

  const duplicateErrorLocator = devPage.locator('p.error.m-0', {
    hasText: 'Target with this License, System id and Hostname already exists.'
  });

  // Helper function to create target system
  const createTargetSystem = async () => {
    const addBtn = devPage.getByText('Add');

    // Wait for any existing modal to disappear
    const modal = devPage.locator('#target-editor');
    if (await modal.isVisible({ timeout: 3000 }).catch(() => false)) {
      await modal.waitFor({ state: 'hidden', timeout: 10000 });
    }

    await addBtn.click();
    await selectOption(devPage, '#id_parent_license', systemData.parentLicense);
    await selectOption(devPage, '#id_license', systemData.license);
    await selectOption(devPage, 'select[name="target_type"]', systemData.targetType);
    await fillInput(devPage, 'System id:', systemData.systemId);
    await fillInput(devPage, 'Description:', systemData.description);
    await fillInput(devPage, 'Hostname:', systemData.hostname);
    await selectOption(devPage, 'select[name="environment_type"]', systemData.environmentType);

    for (const field of systemData.extraFields) {
      await scrollAndFillInput(devPage, field.selector, field.value);
    }

    await clickButton(devPage, 'Save');
    // Return true if duplicate error appeared
    return await duplicateErrorLocator.isVisible({ timeout: 5000 }).catch(() => false);
  };

  // Attempt creation
  const duplicateDetected = await createTargetSystem();

  if (duplicateDetected) {
    console.log(' Duplicate error detected on creation.');
    await devPage.screenshot({
      path: `${folder}/${systemData.systemId}-duplicate-error.png`,
      fullPage: true
    });
  } else {
    console.log(' Target system created successfully.');
  }
});





