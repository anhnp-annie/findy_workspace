import { expect, test } from '@playwright/test';

import { hasBackend, loginAsTestUser, NEEDS_BACKEND } from './helpers';

test.describe('products', () => {
  test.skip(!hasBackend, NEEDS_BACKEND);

  test('searches and paginates through the URL', async ({ page }) => {
    await page.goto('/products');
    // Needs the seeded sample products (SEED_SAMPLE_PRODUCTS=true); other specs add more rows.
    await expect(page.getByText(/Page 1 of \d+/)).toBeVisible();

    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Page 2 of \d+/)).toBeVisible();

    await page.getByRole('searchbox', { name: 'Search products' }).fill('Sample product 12');
    await expect(page).toHaveURL(/q=Sample(\+|%20)product(\+|%20)12/);
    await expect(page.getByRole('link', { name: 'Sample product 12' })).toBeVisible();
    await expect(page.getByText('Page 1 of 1')).toBeVisible();
  });

  test('restores filters from a shared URL', async ({ page }) => {
    await page.goto('/products?q=Sample+product+1&page=1');
    await expect(page.getByRole('searchbox', { name: 'Search products' })).toHaveValue(
      'Sample product 1',
    );
    await expect(page.getByRole('link', { name: 'Sample product 10' })).toBeVisible();
  });

  test('remembers the view mode after reload', async ({ page }) => {
    await page.goto('/products');
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByRole('button', { name: 'Grid view' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Grid view' })).toBeVisible();
  });

  test('creates a product and opens its detail page', async ({ page }) => {
    const name = `E2E product ${Date.now()}`;
    await loginAsTestUser(page);
    await page.goto('/products/new');

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('At least 2 characters')).toBeVisible();

    await page.getByLabel('Product name').fill(name);
    await page.getByLabel('Price').fill('42');
    await page.getByLabel('Status').selectOption('ACTIVE');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { name })).toBeVisible();

    await page.getByRole('link', { name: 'Back to list' }).click();
    await page.getByRole('searchbox', { name: 'Search products' }).fill(name);
    await expect(page.getByRole('link', { name })).toBeVisible();
  });

  test('shows not-found for an unknown product', async ({ page }) => {
    await page.goto('/products/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });
});
