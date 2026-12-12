const { test, expect } = require("@playwright/test");
const { injectAuth } = require("./helpers/auth");

async function setupBudgetMocks(page, overrides = {}) {
  const state = {
    categories: [
      { id: 1, name: "Food" },
      { id: 2, name: "Transport" },
      { id: 3, name: "Bills" },
      { id: 4, name: "Shopping" },
    ],
    budgets: [
      { id: 10, categoryId: 1, limitAmount: 300, period: "monthly" },
      { id: 11, categoryId: 2, limitAmount: 200, period: "weekly" },
      { id: 12, categoryId: 3, limitAmount: 150, period: "daily" },
    ],
    expenses: [
      { id: 100, categoryId: 1, amount: 50 },
      { id: 101, categoryId: 2, amount: 20 },
    ],
    profile: { name: "Alice Tan" },
    notifSettings: {
      browser: true,
      enableBudget: true,
      threshold: 80,
      filterMode: "all",
      selectedCategoryIds: [],
    },
  };

  const cfg = {
    budgetsGetStatus: overrides.budgetsGetStatus ?? 200,
    categoriesGetStatus: overrides.categoriesGetStatus ?? 200,
    expensesGetStatus: overrides.expensesGetStatus ?? 200,
  };

  const safeBody = (req) => {
    try {
      return req.postDataJSON();
    } catch {
      try {
        return JSON.parse(req.postData() || "{}");
      } catch {
        return {};
      }
    }
  };

  const fulfillJson = (route, status, data) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });

  await page.route(/favicon\.ico$/i, (route) =>
    route.fulfill({ status: 204, body: "" })
  );

  // ----- /category
  await page.route(/\/category(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();

    if (req.method() === "GET") {
      return fulfillJson(route, cfg.categoriesGetStatus, state.categories);
    }
    return route.continue();
  });

  // ----- /expense
  await page.route(/\/expense(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();

    if (req.method() === "GET") {
      return fulfillJson(route, cfg.expensesGetStatus, state.expenses);
    }
    return route.continue();
  });

  // ----- /budget + /budget/:id
  await page.route(/\/budget(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();

    const method = req.method();
    const url = new URL(req.url());
    const parts = url.pathname.split("/").filter(Boolean);
    const maybeId = Number(parts[parts.length - 1]);
    const hasId =
      Number.isFinite(maybeId) && /\/budget\/\d+$/i.test(url.pathname);

    if (method === "GET") {
      return fulfillJson(route, cfg.budgetsGetStatus, state.budgets);
    }

    if (method === "POST") {
      const body = safeBody(req);
      const newBudget = {
        id: Date.now(),
        categoryId: Number(body.categoryId),
        limitAmount: Number(body.limitAmount),
        period: body.period ?? "monthly",
      };
      state.budgets.unshift(newBudget);
      return fulfillJson(route, 201, newBudget);
    }

    if (method === "PUT" && hasId) {
      const body = safeBody(req);
      const idx = state.budgets.findIndex((b) => b.id === maybeId);
      if (idx === -1) return fulfillJson(route, 404, { error: "Not found" });

      state.budgets[idx] = {
        ...state.budgets[idx],
        categoryId: Number(body.categoryId ?? state.budgets[idx].categoryId),
        limitAmount: Number(body.limitAmount ?? state.budgets[idx].limitAmount),
        period: body.period ?? state.budgets[idx].period,
      };
      return fulfillJson(route, 200, state.budgets[idx]);
    }

    if (method === "DELETE" && hasId) {
      state.budgets = state.budgets.filter((b) => b.id !== maybeId);
      return fulfillJson(route, 200, { message: "deleted" });
    }

    return route.continue();
  });

  // ----- /profile (profile-ui.js)
  await page.route(/\/profile(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();
    if (req.method() === "GET") return fulfillJson(route, 200, state.profile);
    return route.continue();
  });

  // ----- notification settings
  await page.route(/\/api\/notification-settings(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();

    if (req.method() === "GET") return fulfillJson(route, 200, state.notifSettings);

    if (req.method() === "POST" || req.method() === "PUT") {
      const body = safeBody(req);
      state.notifSettings = { ...state.notifSettings, ...body };
      return fulfillJson(route, 200, state.notifSettings);
    }

    return route.continue();
  });

  await page.route(/\/notification(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();
    return fulfillJson(route, 200, []);
  });

  return state;
}

test.describe("Budget - High Coverage (Current UI)", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page, { name: "Alice Tan" });
    await setupBudgetMocks(page);
    await page.goto("/budget.html");
    await expect(page.locator("h1.title")).toHaveText("Budget Planner");
  });

  test("unauthenticated redirects to login", async ({ page }) => {
    // new isolated page without auth
    const context = page.context();
    const p = await context.newPage();
    await p.addInitScript(() => localStorage.clear());
    await p.goto("/budget.html");
    await expect(p).toHaveURL(/login\.html$/);
    await p.close();
  });

  test("core UI exists", async ({ page }) => {
    await expect(page.locator("#budgetCategory")).toBeVisible();
    await expect(page.locator("#budgetAmount")).toBeVisible();
    await expect(page.locator("#budgetPeriod")).toBeVisible();
    await expect(page.locator("#budgetList")).toBeAttached();
    await expect(page.locator("#budgetPagination")).toBeAttached();
  });

  test("shows user name", async ({ page }) => {
    await expect(page.locator("#userName")).toHaveText("Alice Tan");
  });

  test("navbar highlights Budget (at least one link)", async ({ page }) => {
    const links = page.locator('a[href="budget.html"]');
    await expect(links.first()).toHaveClass(/active/);
  });

  test("dark mode toggles + persists localStorage", async ({ page }) => {
    const body = page.locator("body");
    const toggle = page.locator("#darkToggle");

    await expect(body).not.toHaveClass(/dark/);
    await toggle.click();
    await expect(body).toHaveClass(/dark/);

    const stored = await page.evaluate(() => localStorage.getItem("darkMode"));
    expect(stored).toBe("true");

    await toggle.click();
    await expect(body).not.toHaveClass(/dark/);
  });

  test("mobile menu open/close works (dropdown panel)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(page.locator("h1.title")).toHaveText("Budget Planner");

    const btn = page.locator("#navMenuBtn");
    const dd = page.locator("#navDropdown");

    await expect(btn).toBeVisible();

    await btn.click();
    await expect(dd).toHaveClass(/open/);

    await page.mouse.click(5, 5);
    await expect(dd).not.toHaveClass(/open/);

    await btn.click();
    await expect(dd).toHaveClass(/open/);
    await page.keyboard.press("Escape");
    await expect(dd).not.toHaveClass(/open/);
  });

  test("dropdown excludes categories that already have budgets", async ({ page }) => {
    // budgets exist for 1,2,3 so only Shopping (4) should remain
    await expect(page.locator("#budgetCategory option")).toHaveCount(2);
    await expect(page.locator("#budgetCategory")).toContainText("Shopping");
    await expect(page.locator("#budgetCategory")).not.toContainText("Food");
  });

  test("initial list renders with pagination (2 per page)", async ({ page }) => {
    await expect(page.locator(".budget-card")).toHaveCount(2);
    await expect(page.locator("#budgetPagination")).toContainText("Page 1 of 2");
  });

  test("pagination: next/prev updates page + disables at ends", async ({ page }) => {
    const prev = page.getByRole("button", { name: "Prev" });
    const next = page.getByRole("button", { name: "Next" });

    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();

    await next.click();
    await expect(page.locator("#budgetPagination")).toContainText("Page 2 of 2");
    await expect(next).toBeDisabled();
    await expect(prev).toBeEnabled();

    await prev.click();
    await expect(page.locator("#budgetPagination")).toContainText("Page 1 of 2");
  });

  test("insights totals are correct", async ({ page }) => {
    await expect(page.locator("#insightTotalLimit")).toHaveText("$650.00");
    await expect(page.locator("#insightTotalSpent")).toHaveText("$70.00");
    await expect(page.locator("#insightRemaining")).toHaveText("$580.00");
    await expect(page.locator("#insightUtilisation")).toHaveText("11%");
    await expect(page.locator("#utilisationRing")).toContainText("11%");
  });

  test("overview graph renders bars for each budget", async ({ page }) => {
    // 3 budgets exist
    await expect(page.locator("#budgetOverviewGraph .overview-bar")).toHaveCount(3);
  });

  test("modal: edit opens, prefilled fields exist, cancel closes without PUT", async ({ page }) => {
    let putCount = 0;
    page.on("request", (req) => {
      if (req.method() === "PUT" && /\/budget\/\d+$/i.test(new URL(req.url()).pathname)) putCount++;
    });

    await page.locator(".budget-card").filter({ hasText: "Food" }).getByRole("button", { name: "Edit" }).click();
    await expect(page.locator("#budgetModal")).toHaveClass(/show/);

    // prefilled
    await expect(page.locator("#modalLimitAmount")).not.toHaveValue("");
    await expect(page.locator("#modalPeriod")).not.toHaveValue("");

    await page.locator("#budgetModalCancel").click();
    await expect(page.locator("#budgetModal")).not.toHaveClass(/show/);

    await page.waitForTimeout(150);
    expect(putCount).toBe(0);
  });

  test("modal: edit save triggers PUT payload + UI updates + toast appears", async ({ page }) => {
    await page.locator(".budget-card").filter({ hasText: "Food" }).getByRole("button", { name: "Edit" }).click();
    await expect(page.locator("#budgetModal")).toHaveClass(/show/);

    await page.fill("#modalLimitAmount", "333");
    await page.selectOption("#modalPeriod", "weekly");

    const [putReq] = await Promise.all([
      page.waitForRequest((req) => req.method() === "PUT" && /\/budget\/\d+$/i.test(new URL(req.url()).pathname)),
      page.locator("#budgetModalConfirm").click(),
    ]);

    let body = {};
    try { body = putReq.postDataJSON(); } catch { body = JSON.parse(putReq.postData() || "{}"); }

    expect(Number(body.limitAmount)).toBe(333);
    expect(body.period).toBe("weekly");
    expect(Number(body.categoryId)).toBe(1);

    await expect(page.locator("#toast")).toContainText("Budget updated");
    await expect(page.locator("#budgetList")).toContainText("Limit: $333.00");
    await expect(page.locator("#budgetList")).toContainText("WEEKLY");
  });

  test("modal: delete confirm triggers DELETE + removes item + toast appears", async ({ page }) => {
    await page.locator(".budget-card").filter({ hasText: "Transport" }).getByRole("button", { name: "Delete" }).click();
    await expect(page.locator("#budgetModal")).toHaveClass(/show/);

    const [delReq] = await Promise.all([
      page.waitForRequest((req) => req.method() === "DELETE" && /\/budget\/\d+$/i.test(new URL(req.url()).pathname)),
      page.locator("#budgetModalConfirm").click(),
    ]);

    expect(delReq.url().toLowerCase()).toContain("/budget/");
    await expect(page.locator("#toast")).toContainText("Budget deleted");
    await expect(page.locator("#budgetList")).not.toContainText("Transport");
  });

  test("modal closes via ESC and backdrop click", async ({ page }) => {
    await page.locator(".budget-card").filter({ hasText: "Food" }).getByRole("button", { name: "Edit" }).click();
    await expect(page.locator("#budgetModal")).toHaveClass(/show/);

    await page.keyboard.press("Escape");
    await expect(page.locator("#budgetModal")).not.toHaveClass(/show/);

    await page.locator(".budget-card").filter({ hasText: "Food" }).getByRole("button", { name: "Edit" }).click();
    await expect(page.locator("#budgetModal")).toHaveClass(/show/);

    // click backdrop (modal element itself)
    await page.locator("#budgetModal").click({ position: { x: 5, y: 5 } });
    await expect(page.locator("#budgetModal")).not.toHaveClass(/show/);
  });

  test("add validation: missing category blocks POST + shows inline error", async ({ page }) => {
    let postCount = 0;
    page.on("request", (req) => {
      const p = new URL(req.url()).pathname;
      if (req.method() === "POST" && /\/budget\/?$/i.test(p)) postCount++;
    });

    await page.selectOption("#budgetCategory", { value: "" });
    await page.fill("#budgetAmount", "200");
    await page.getByRole("button", { name: "Save Budget" }).click();

    await expect(page.locator("#budgetError")).toContainText("Please select a category");
    await page.waitForTimeout(150);
    expect(postCount).toBe(0);
  });

  test("add success: POST sent + list updates + dropdown becomes disabled when all used", async ({ page }) => {
    // Only Shopping is available initially
    await page.selectOption("#budgetCategory", { value: "4" });
    await page.fill("#budgetAmount", "999");
    await page.selectOption("#budgetPeriod", "monthly");

    const [postReq] = await Promise.all([
      page.waitForRequest((req) => req.method() === "POST" && /\/budget\/?$/i.test(new URL(req.url()).pathname)),
      page.getByRole("button", { name: "Save Budget" }).click(),
    ]);

    let body = {};
    try { body = postReq.postDataJSON(); } catch { body = JSON.parse(postReq.postData() || "{}"); }
    expect(Number(body.categoryId)).toBe(4);
    expect(Number(body.limitAmount)).toBe(999);

    await expect(page.locator("#toast")).toContainText("Budget created");

    await expect(page.locator("#budgetList")).toContainText("Shopping", { timeout: 10000 });
    await expect(page.locator("#budgetList")).toContainText("Limit: $999.00");

    await expect(page.locator("#budgetCategory")).toContainText(
      "All categories already have budgets",
      { timeout: 10000 }
    );
  });

  test("API 401 from /budget triggers redirect to login (session expired)", async ({ page }) => {
    const context = page.context();
    const p = await context.newPage();

    await injectAuth(p, { name: "Alice Tan" });
    await setupBudgetMocks(p, { budgetsGetStatus: 401 });

    await p.goto("/budget.html");
    await expect(p).toHaveURL(/login\.html$/);
    await p.close();
  });

  test("logout confirm clears auth + redirects to login", async ({ page }) => {
    // accept confirm
    page.once("dialog", async (d) => d.accept());

    await page.getByRole("button", { name: "Logout" }).click();
    await expect(page).toHaveURL(/login\.html$/);

    const token = await page.evaluate(() => localStorage.getItem("token"));
    expect(token).toBe(null);
  });
});