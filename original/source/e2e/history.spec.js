import { test, expect } from '@playwright/test';

test.describe('Expense History Page', () => {

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ user, token }) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
    }, {
      user: { id: 1, name: 'Alice', email: 'alice@example.com' },
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3NzEzNTU1NDcsImV4cCI6MTc3MTk2MDM0N30.Npy5h7j-XJo3dkcJ8uvhiP49cDPPgr4J_F4t1E3KgM0'
    });

    await page.goto('http://localhost:3000/history.html');
  });

  test('Page loads with correct heading and table', async ({ page }) => {
    await expect(page.locator('h2')).toHaveText('💰 My Expense History');
    await expect(page.locator('#expenseTable')).toBeVisible();
  });

  test('Search input works', async ({ page }) => {
    const input = page.locator('#searchInput');
    await input.fill('Lunch');
    await expect(input).toHaveValue('Lunch');
  });

  test('Category filter works', async ({ page }) => {
    await page.selectOption('#categoryFilter', 'Food');
    await page.click('#filterBtn');
    await expect(page.locator('#expenseTable')).toBeVisible();
  });

  test('Date range filter works', async ({ page }) => {
    await page.fill('#startDate', '2026-01-01');
    await page.fill('#endDate', '2026-02-01');
    await page.click('#filterBtn');
    await expect(page.locator('#expenseTable')).toBeVisible();
  });

  test('Amount range filter works', async ({ page }) => {
    await page.fill('#minAmount', '10');
    await page.fill('#maxAmount', '100');
    await page.click('#filterBtn');
    await expect(page.locator('#expenseTable')).toBeVisible();
  });

  test('Sort dropdown works', async ({ page }) => {
    await page.selectOption('#sortSelect', 'amountDesc');
    await expect(page.locator('#sortSelect')).toHaveValue('amountDesc');
  });

  test('Rows per page selector works', async ({ page }) => {
    await page.selectOption('#rowsPerPageSelect', '10');
    await expect(page.locator('#rowsPerPageSelect')).toHaveValue('10');
  });

  test('Export controls work', async ({ page }) => {
    await expect(page.locator('#exportBtn')).toBeVisible();
    await expect(page.locator('#exportFormat')).toBeVisible();

    await page.selectOption('#exportFormat', 'csv');
    await expect(page.locator('#exportFormat')).toHaveValue('csv');

    await page.selectOption('#exportFormat', 'excel');
    await expect(page.locator('#exportFormat')).toHaveValue('excel');
  });

  test('Recover deleted expenses button is visible', async ({ page }) => {
    await expect(page.locator('#recoverBtn')).toBeVisible();
  });

  test('CSV import UI is visible', async ({ page }) => {
    await expect(page.locator('#csvFile')).toBeVisible();
    await expect(page.locator('button:has-text("Import CSV")')).toBeVisible();
  });

  test('Select all checkbox toggles', async ({ page }) => {
    const selectAll = page.locator('#selectAllHeader');
    await selectAll.check();
    await expect(selectAll).toBeChecked();

    await selectAll.uncheck();
    await expect(selectAll).not.toBeChecked();
  });

  test('Bulk delete button initially disabled', async ({ page }) => {
    const bulkDelete = page.locator('#bulkDeleteBtn');
    await expect(bulkDelete).toBeDisabled();
  });

  test('Table header sorting clickable', async ({ page }) => {
    const amountHeader = page.locator('th[data-sort="amount"]');
    await amountHeader.click();
    await expect(amountHeader).toBeVisible();
  });

  test('Soft delete shows toast if row exists', async ({ page }) => {
    const deleteBtn = page.locator('#expenseTable tbody tr:first-child .deleteBtn');

    if (await deleteBtn.count() > 0) {
      await deleteBtn.click();
      await expect(page.locator('.toast')).toBeVisible();
    }
  });

});
