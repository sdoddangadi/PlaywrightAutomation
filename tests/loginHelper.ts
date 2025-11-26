// tests/loginHelper.ts
import { Page } from '@playwright/test';
import { authenticator } from 'otplib';
import * as dotenv from 'dotenv';


dotenv.config({ path: 'secret.env' });

// Allow slight TOTP drift (±30s)
authenticator.options = { window: 1 }; 

// Load environment variables
const SECRET_2FA = process.env.SECRET_2FA;
export const VALID_USERNAME = process.env.VALID_USERNAME;
export const VALID_PASSWORD = process.env.VALID_PASSWORD;
// Optional legacy/test account (used by some older specs)
export const LEGACY_USERNAME = process.env.LEGACY_USERNAME;
export const LEGACY_PASSWORD = process.env.LEGACY_PASSWORD;

// Runtime validation
if (!SECRET_2FA || !VALID_USERNAME || !VALID_PASSWORD) {
  throw new Error(
    'Missing environment variables. Please check secret.env for SECRET_2FA, VALID_USERNAME, VALID_PASSWORD.'
  );
}

// Login URL
export const LOGIN_URL =
  'https://cas.smartersec.com/cas/login?service=http%3A%2F%2Fglobal-platform.smartersec.com%2Faccounts%2Flogin%2F%3Fnext%3D%252Fglobal_app%252Fglobal-accounts%252F';

// Fill login form helper
export async function fillLoginForm(page: Page, username: string, password: string) {
  const usernameInput = page.getByRole('textbox', { name: 'Username' });
  const passwordInput = page.getByRole('textbox', { name: 'Password' });
  const loginButton = page.getByRole('button', { name: 'Login' });

  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await loginButton.click();
}

// Main login & save session
export async function loginAndSaveState(page: Page, storagePath = 'auth.json') {
  console.log(' Navigating to login page...');
  await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded' });

  // Wait for username & password fields to be visible
  const usernameInput = page.getByRole('textbox', { name: 'Username' });
  const passwordInput = page.getByRole('textbox', { name: 'Password' });
  await Promise.all([
    usernameInput.waitFor({ state: 'visible' }),
    passwordInput.waitFor({ state: 'visible' }),
  ]);

  let attempts = 2;
  let lastError: string | undefined;

  while (attempts > 0) {
    const token = authenticator.generate(SECRET_2FA!); // generate TOTP last-moment
    const passwordWithToken = `${VALID_PASSWORD!}${token}`;
    console.log(`Timestamp: ${new Date().toISOString()},  Generated 2FA token: ${token}`);

     await new Promise((res) => setTimeout(res, 5000));
     
    await usernameInput.fill(VALID_USERNAME!);
    await passwordInput.fill(passwordWithToken);
    await page.getByRole('button', { name: 'Login' }).click();

    // Wait for success URL or error message
    try {
      const result = await Promise.race([
        page.waitForURL(/global-platform\.smartersec\.com\/global_app/, { timeout: 10000 }).then(() => 'success'),
        page.waitForSelector('text=Invalid or missing Two-Factor-Authentication Token.', { timeout: 10000 }).then(() => '2fa-error'),
        page.waitForSelector('text=The username or password is not correct', { timeout: 10000 }).then(() => 'invalid-creds'),
      ]);

      if (result === 'success') {
        console.log('Login successful → saving auth session');
        await page.context().storageState({ path: storagePath });
        return;
      }

      if (result === '2fa-error') {
        lastError = '2FA token expired or incorrect.';
        attempts -= 1;
        console.warn(`2FA token failed, retrying... (${attempts} attempts left)`);
        continue; // retry once
      }

      if (result === 'invalid-creds') {
        throw new Error('Login failed: invalid username or password.');
      }

    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(`Login failed after retrying: ${lastError}`);
}


// ------------------- Screenshot Helpers -------------------


//Convert test titles or strings into safe filenames
export function sanitizeFileName(name: string): string {
  return name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-_]/g, '').toLowerCase();
}
