import { test, expect } from '@playwright/test';

test.describe('Edit Expense Page', () => {

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ user, token }) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
    }, {
      user: { id: 1, name: 'Alice', email: 'alice@example.com' },
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3NzEzNTU1NDcsImV4cCI6MTc3MTk2MDM0N30.Npy5h7j-XJo3dkcJ8uvhiP49cDPPgr4J_F4t1E3KgM0'
    });

    await page.goto('http://localhost:3000/edit-expense.html?id=1');
  });

  test('Page loads with edit form', async ({ page }) => {
    await expect(page.locator('h2')).toHaveText('Edit Expense');
    await expect(page.locator('#editForm')).toBeVisible();
  });

  test('Form fields are visible', async ({ page }) => {
    await expect(page.locator('#editCategory')).toBeVisible();
    await expect(page.locator('#editAmount')).toBeVisible();
    await expect(page.locator('#editDate')).toBeVisible();
    await expect(page.locator('#editDescription')).toBeVisible();
  });



  test('User can edit amount and description', async ({ page }) => {
    await page.locator('#editAmount').fill('25.50');
    await page.locator('#editDescription').fill('Updated lunch expense');

    await expect(page.locator('#editAmount')).toHaveValue('25.50');
    await expect(page.locator('#editDescription'))
      .toHaveValue('Updated lunch expense');
  });

  test('Cancel link navigates back to history page', async ({ page }) => {
    await page.click('.cancel-link');
    await expect(page).toHaveURL(/history\.html/);
  });

});
