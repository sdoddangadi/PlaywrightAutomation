// tests/login.setup.ts
import { test as setup } from '@playwright/test';
import { loginAndSaveState } from './loginHelper';

setup('Login and save auth session', async ({ page }) => {
  console.log('Logging in and saving auth session');
  // Save storage state for chromium e2e project so e2e tests can reuse it
  await loginAndSaveState(page, 'auth-chromium.json');
  console.log('✅ Login successful, session saved → auth-chromium.json');
});
