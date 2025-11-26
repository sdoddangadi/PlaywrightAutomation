import { Page } from '@playwright/test';

// Common test utilities shared across specs to avoid duplication.
export function getBrowserFolder(browserName: string) {
  return `screenshots/${browserName}`;
}

// Timestamp helper used by some tests. Format: YYYY-MM-DD_HH-MM-SS
export function getTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
}

// Optional: simple navigator helper to open the global app root (used by some tests)
export async function openGlobalAppRoot(page: Page) {
  await page.goto('https://global-platform.smartersec.com/global_app/');
}
