import { test, expect } from "@playwright/test";

test.describe("Deleted Expenses Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ({ user, token }) => {
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("token", token);
        localStorage.setItem("darkMode", "false");
      },
      {
        user: { id: 1, name: "Alice", email: "alice@example.com" },
        token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3NzEzNTU1NDcsImV4cCI6MTc3MTk2MDM0N30.Npy5h7j-XJo3dkcJ8uvhiP49cDPPgr4J_F4t1E3KgM0",
      }
    );

    await page.goto("http://localhost:3000/deleted-expenses.html");
  });

  test("Page loads correctly", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 2 })).toContainText("Deleted Expenses");
  await expect(page.getByRole("table")).toBeVisible();
});


  test("Recover All and Delete All buttons are visible", async ({ page }) => {
    await expect(page.locator("#recoverAllBtn")).toBeVisible();
    await expect(page.locator("#deleteAllBtn")).toBeVisible();
  });

  test("Sorting dropdown works", async ({ page }) => {
    const sortSelect = page.locator("#deletedSort");

    await sortSelect.selectOption("amountDesc");
    await expect(sortSelect).toHaveValue("amountDesc");

    await sortSelect.selectOption("categoryAsc");
    await expect(sortSelect).toHaveValue("categoryAsc");
  });

  test("Select all deleted checkbox toggles", async ({ page }) => {
    const selectAll = page.locator("#selectAllDeleted");

    await selectAll.check();
    await expect(selectAll).toBeChecked();

    await selectAll.uncheck();
    await expect(selectAll).not.toBeChecked();
  });

test("Pagination controls exist", async ({ page }) => {
  await expect(page.getByRole("button", { name: /Prev/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Next/i })).toBeVisible();
});


  test("Recover All triggers toast notification", async ({ page }) => {
    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    await page.click("#recoverAllBtn");

    const toastContainer = page.locator("#toastContainer");
    await expect(toastContainer).toBeVisible();

    const toast = page.locator(".toast").last();
    await expect(toast).toBeVisible({ timeout: 5000 });
  });

  test("Delete All triggers toast notification", async ({ page }) => {
    page.on("dialog", async (dialog) => {
      await dialog.accept();
    });

    await page.click("#deleteAllBtn");

    const toast = page.locator(".toast").last();
    await expect(toast).toBeVisible({ timeout: 5000 });
  });

  test("User avatar and name are displayed", async ({ page }) => {
    await expect(page.locator("#userName")).toHaveText("Alice");
    await expect(page.locator("#userAvatar")).toBeVisible();
  });

  test("Theme toggle switches dark mode", async ({ page }) => {
    const toggle = page.locator("#themeToggle");
    const html = page.locator("html");

    // Ensure known starting point (optional but makes it stable)
    await expect(html).toHaveAttribute("data-theme", "light");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "dark");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "light");
  });

  test("Logout clears user and redirects", async ({ page }) => {
    await page.click(".logout-btn");
    await expect(page).toHaveURL(/login\.html/);
  });
});
