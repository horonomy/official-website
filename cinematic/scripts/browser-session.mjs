import {chromium, webkit} from '@playwright/test';
import assert from 'node:assert/strict';

const engines = {chromium, webkit};
export const engine = process.env.BROWSER || 'chromium';

export function launchBrowser() {
  if (!Object.hasOwn(engines, engine)) {
    throw new Error('BROWSER must be chromium or webkit');
  }
  const channel = engine === 'chromium' ? process.env.CHROME_CHANNEL : undefined;
  return engines[engine].launch({headless: true, channel});
}

export async function openPreview(page, url) {
  // Keep test traffic out of corporate analytics. Every application resource
  // and navigation still uses the actual preview origin.
  await page.context().route(/^https:\/\/(?:www\.)?(?:googletagmanager|google-analytics)\.com\//, route =>
    route.fulfill({status: 200, contentType: 'application/javascript', body: ''}));
  await page.goto(url);
  if (await page.getByRole('region', {name: 'Cookie consent'}).count()) {
    await page.getByRole('button', {name: 'Reject', exact: true}).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('horonomy-analytics-consent')), 'denied');
  }
}
