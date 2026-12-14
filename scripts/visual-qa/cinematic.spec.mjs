import {expect, test} from '@playwright/test';
import {products} from '../../cinematic/public/atlas/catalogue.mjs';

const site = 'http://127.0.0.1:4174';

test('cinematic entries, corporate consent and eight public product profiles', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => new URL(route.request().url()).origin === site
    ? route.continue() : route.abort());
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto(site);
  await page.getByRole('button', {name: 'Reject', exact: true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-catalogue', 'ready');
  await page.locator('#open-about').click();
  await expect(page.getByRole('navigation', {name: 'Company resources'}).getByText('Blog')).toHaveAttribute('href', '/blog');
  await page.locator('#about .close').click();
  for (const [view, renderer] of [['instrument','atlas-crafted-canvas'], ['firmament','canvas-catalogue']]) {
    await page.locator('[data-portal="' + view + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-atlas-renderer', renderer);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://horonom.com/atlas/');
    const picker = page.locator('#project-list button');
    await expect(picker).toHaveCount(products.length);
    for (const [i, product] of products.entries()) {
      await picker.nth(i).click();
      await expect(page.locator('#product-name')).toHaveText(product.name);
      await expect(page.locator('#product-links a')).toHaveCount(product.links.length);
    }
    await page.locator('a.back').click();
    await expect(page.locator('#open-about')).toBeVisible();
    await expect(page.getByRole('button', {name: 'Reject', exact: true})).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

for (const failure of ['missing context', 'failed copy']) {
  test('instrument keeps the original plates after a ' + failure, async ({page}) => {
    await page.route('https://**/*', route => route.abort());
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.addInitScript(failure => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (type === '2d' && this.width === 2048 && this.height === 2048) {
          window.plateFailureObserved = true;
          if (failure === 'missing context') return null;
          return {drawImage() { throw new Error('Simulated canvas copy failure'); }};
        }
        return getContext.call(this, type, ...args);
      };
    }, failure);
    await page.goto(site + '/atlas/?view=instrument');
    await page.getByRole('button', {name: 'Reject', exact: true}).click();
    await expect(page.locator('#dial')).toHaveAttribute('data-layer-source', 'prepared');
    await expect(page.locator('#dial')).toHaveAttribute('data-focus-settled', 'true');
    expect(await page.evaluate(() => window.plateFailureObserved)).toBe(true);
    await page.locator('#next').click();
    await expect(page.locator('#dial')).toHaveAttribute('data-focus-product', 'fornax');
  });
}
