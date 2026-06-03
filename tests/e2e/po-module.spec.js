// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * PO Module E2E Tests
 *
 * Seed reference (002_seed_procurement_mvp.sql):
 *   PR-2026-0001 — APPROVED
 *     Line 1: BRG-6205 "Bearing 6205"             qty_requested=20, qty_allocated=12 → qtyOpen=8
 *     Line 2: GLV-IND  "Industrial Safety Gloves"  qty_requested=50, qty_allocated=20 → qtyOpen=30
 */

test.describe('PO Module', () => {
  test.describe('Happy path — create draft and submit', () => {
    test('navigates to PO list from nav', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('link', { name: /purchase orders/i }).first().click();
      await expect(page).toHaveURL(/\/purchase-orders/);
      await expect(page.getByRole('heading', { name: 'Purchase Orders' })).toBeVisible();
    });

    test('creates a draft PO and submits it', async ({ page }) => {
      // ── 1. Open the Create PO form ──────────────────────────────────────────
      await page.goto('/purchase-orders/new');
      await expect(page.getByRole('heading', { name: 'Create Purchase Order' })).toBeVisible();

      // ── 2. Fill vendor name ─────────────────────────────────────────────────
      const vendorInput = page.locator('input[placeholder="Type..."]');
      await vendorInput.fill('PT Maju Jaya Supplier');

      // ── 3. Select the first available PR line (Bearing 6205, qtyOpen=8) ─────
      const rows = page.locator('table tbody tr');
      // Wait for at least one data row (seed data must be loaded)
      await expect(rows.first()).not.toContainText('No open PR lines available.');

      const bearingRow = rows.filter({ hasText: 'BRG-6205' });
      await expect(bearingRow).toBeVisible();

      // Check the checkbox for that row
      const rowCheckbox = bearingRow.locator('input[type="checkbox"]');
      await rowCheckbox.check();

      // ── 4. Enter a valid allocate qty (≤ qtyOpen of 8) ─────────────────────
      const qtyInput = bearingRow.locator('input[type="number"]').first();
      await qtyInput.fill('5');

      // ── 5. Confirm estimated total updates ──────────────────────────────────
      // 5 × 85,000 = 425,000  →  displayed as "425,000.00"
      await expect(page.locator('.summary-value').last()).toContainText('425,000.00');

      // ── 6. Submit the form to save as draft ─────────────────────────────────
      await page.getByRole('button', { name: 'Save As Draft' }).click();

      // ── 7. Should redirect to the detail page ────────────────────────────────
      await expect(page).toHaveURL(/\/purchase-orders\/[0-9a-f-]+$/);
      await expect(page.getByRole('heading', { name: 'Purchase Order Detail' })).toBeVisible();

      // ── 8. Verify PO data on detail page ────────────────────────────────────
      await expect(page.locator('.status-badge')).toContainText('DRAFT');
      await expect(page.getByText('PT Maju Jaya Supplier')).toBeVisible();

      // BRG-6205 line should appear in the PO lines table
      const detailRows = page.locator('table tbody tr');
      const detailLine = detailRows.filter({ hasText: 'BRG-6205' });
      await expect(detailLine).toBeVisible();
      await expect(detailLine).toContainText('5'); // qty ordered

      // ── 9. Submit the PO ─────────────────────────────────────────────────────
      await page.getByRole('button', { name: 'Submit PO' }).click();

      // Status badge should change to SUBMITTED
      await expect(page.locator('.status-badge')).toContainText('SUBMITTED');
      // Submit button disappears after submission
      await expect(page.getByRole('button', { name: 'Submit PO' })).toBeHidden();
    });

    test('newly created PO appears in the PO list', async ({ page }) => {
      // Create a minimal PO first
      await page.goto('/purchase-orders/new');
      await page.locator('input[placeholder="Type..."]').fill('PT List Check Vendor');

      const glovesRow = page.locator('table tbody tr').filter({ hasText: 'GLV-IND' });
      await glovesRow.locator('input[type="checkbox"]').check();
      await glovesRow.locator('input[type="number"]').first().fill('3');
      await page.getByRole('button', { name: 'Save As Draft' }).click();
      await expect(page).toHaveURL(/\/purchase-orders\/[0-9a-f-]+$/);

      // Navigate to list and confirm the PO is present
      await page.goto('/purchase-orders');
      await expect(page.locator('table tbody')).toContainText('PT List Check Vendor');
    });
  });

  test.describe('Negative path — over-allocation', () => {
    test('shows error when allocate qty exceeds qtyOpen', async ({ page }) => {
      await page.goto('/purchase-orders/new');
      await page.locator('input[placeholder="Type..."]').fill('PT Over Alloc Test');

      // Select Bearing 6205 row (qtyOpen = 8)
      const bearingRow = page.locator('table tbody tr').filter({ hasText: 'BRG-6205' });
      await bearingRow.locator('input[type="checkbox"]').check();

      // Enter qty that exceeds qtyOpen (8)
      const qtyInput = bearingRow.locator('input[type="number"]').first();
      await qtyInput.fill('9');

      // Inline field error should appear on the row
      await expect(bearingRow.locator('.field-error')).toContainText('Exceeds open qty');

      // Attempting to save should show the form-level error
      await page.getByRole('button', { name: 'Save As Draft' }).click();

      const formError = page.locator('.error');
      await expect(formError).toBeVisible();
      await expect(formError).toContainText('Allocate QTY');
      await expect(formError).toContainText('exceeds remaining open qty');

      // Must stay on the create page
      await expect(page).toHaveURL(/\/purchase-orders\/new$/);
    });

    test('shows error when no lines are selected', async ({ page }) => {
      await page.goto('/purchase-orders/new');
      await page.locator('input[placeholder="Type..."]').fill('PT No Lines Vendor');

      await page.getByRole('button', { name: 'Save As Draft' }).click();

      const formError = page.locator('.error');
      await expect(formError).toBeVisible();
      await expect(formError).toContainText('select at least one PR line');
    });

    test('shows error when vendor name is empty', async ({ page }) => {
      await page.goto('/purchase-orders/new');
      // Do NOT fill vendor name

      const bearingRow = page.locator('table tbody tr').filter({ hasText: 'BRG-6205' });
      await bearingRow.locator('input[type="checkbox"]').check();
      await bearingRow.locator('input[type="number"]').first().fill('2');

      await page.getByRole('button', { name: 'Save As Draft' }).click();

      const formError = page.locator('.error');
      await expect(formError).toBeVisible();
      await expect(formError).toContainText('Vendor Name is required');
    });
  });
});
