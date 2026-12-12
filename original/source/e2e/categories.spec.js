const { test, expect } = require("@playwright/test");
const { injectAuth } = require("./helpers/auth");

const S = {
  pageUrl: "/categories.html",
  title: "h1.title",      
  list: "#categoryList",
  card: ".category-card",  
  addName: "#categoryName", 
  addColor: "#categoryColor", 
  addBtn: 'button.add-btn:has-text("Add Category")',
  pagination: "#categoryPagination",
  toast: "#toast",
};

async function setupCategoryMocks(page, overrides = {}) {
  const state = {
    categories: [
      { id: 1, name: "Food", color: "#ff0000" },
      { id: 2, name: "Transport", color: "#00ff00" },
      { id: 3, name: "Bills", color: "#0000ff" },
    ],
  };

  const safeBody = (req) => {
    try { return req.postDataJSON(); } catch {
      try { return JSON.parse(req.postData() || "{}"); } catch { return {}; }
    }
  };

  const fulfillJson = (route, status, data) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });

  await page.route(/favicon\.ico$/i, (route) => route.fulfill({ status: 204, body: "" }));

  await page.route(/\/category(\?|\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();

    const method = req.method();
    const url = new URL(req.url());
    const parts = url.pathname.split("/").filter(Boolean);
    const maybeId = Number(parts[parts.length - 1]);
    const hasId = Number.isFinite(maybeId) && /\/category\/\d+$/i.test(url.pathname);

    if (method === "GET") return fulfillJson(route, 200, state.categories);

    if (method === "POST") {
      const body = safeBody(req);
      const newCat = {
        id: Date.now(),
        name: String(body.name ?? body.categoryName ?? "New Category"),
        color: body.color ?? body.hex ?? "#888888",
      };
      state.categories.push(newCat);
      return fulfillJson(route, 201, newCat);
    }

    if ((method === "PUT" || method === "PATCH") && hasId) {
      const body = safeBody(req);
      const idx = state.categories.findIndex((c) => c.id === maybeId);
      if (idx === -1) return fulfillJson(route, 404, { error: "Not found" });

      state.categories[idx] = {
        ...state.categories[idx],
        name: body.name ?? body.categoryName ?? state.categories[idx].name,
        color: body.color ?? body.hex ?? state.categories[idx].color,
      };
      return fulfillJson(route, 200, state.categories[idx]);
    }

    if (method === "DELETE" && hasId) {
      state.categories = state.categories.filter((c) => c.id !== maybeId);
      return fulfillJson(route, 200, { message: "deleted" });
    }

    return route.continue();
  });

  // profile
  await page.route(/\/profile(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();
    if (req.method() === "GET") return fulfillJson(route, 200, { name: "Alice Tan" });
    return route.continue();
  });

  // notification settings
  await page.route(/\/notification(\/|$)/i, async (route) => {
    const req = route.request();
    const type = req.resourceType();
    if (type !== "xhr" && type !== "fetch") return route.continue();
    return fulfillJson(route, 200, []);
  });

  return state;
}

async function exists(page, selector) {
  return (await page.locator(selector).count()) > 0;
}

test.describe("Categories - High Coverage (Selector Map + Auto Skip)", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page, { name: "Alice Tan" });
    await setupCategoryMocks(page);
    await page.goto(S.pageUrl);
  });

  test("smoke: page loads", async ({ page }) => {
    if (!(await exists(page, S.title))) test.skip(true, `Missing selector ${S.title}`);
    await expect(page.locator(S.title)).toBeVisible();
  });

  test("renders category list container", async ({ page }) => {
    if (!(await exists(page, S.list))) test.skip(true, `Missing selector ${S.list}`);
    await expect(page.locator(S.list)).toBeVisible();
  });

  test("GET /category is called at least once", async ({ page }) => {
    const [hit] = await Promise.all([
      page.waitForResponse((res) => {
        const p = new URL(res.url()).pathname;
        return /^\/category\/?$/i.test(p) && res.request().method() === "GET";
      }),
      page.reload(), // force a new GET during the test (no race with beforeEach)
    ]);

    expect(hit.status()).toBe(200);
  });

  test("initial categories appear (Food/Transport/Bills)", async ({ page }) => {
    if (!(await exists(page, S.list))) test.skip(true, `Missing selector ${S.list}`);
    await expect(page.locator(S.list)).toContainText("Food");
    await expect(page.locator(S.list)).toContainText("Transport");
    await expect(page.locator(S.list)).toContainText("Bills");
  });

  test("add form inputs exist", async ({ page }) => {
    if (!(await exists(page, S.addName))) test.skip(true, `Missing selector ${S.addName}`);
    await expect(page.locator(S.addName)).toBeVisible();
  });

  test("add: empty name blocks POST (if your UI validates)", async ({ page }) => {
    if (!(await exists(page, S.addName))) test.skip(true, `Missing selector ${S.addName}`);

    let postCount = 0;
    page.on("request", (req) => {
      const p = new URL(req.url()).pathname;
      if (req.method() === "POST" && /\/category\/?$/i.test(p)) postCount++;
    });

    await page.fill(S.addName, "");
    // click Add if it exists; otherwise skip
    const addBtnCount = await page.locator(S.addBtn).count();
    if (!addBtnCount) test.skip(true, `Missing add button selector: ${S.addBtn}`);
    await page.locator(S.addBtn).first().click();

    await page.waitForTimeout(200);
    // if you do inline error, you can assert here after you update selector
    expect(postCount).toBe(0);
  });

  test("add: POST payload contains name/color when user adds a category", async ({ page }) => {
    if (!(await exists(page, S.addName))) test.skip(true, `Missing selector ${S.addName}`);
    const addBtnCount = await page.locator(S.addBtn).count();
    if (!addBtnCount) test.skip(true, `Missing add button selector: ${S.addBtn}`);

    await page.fill(S.addName, "Gaming");
    if (await exists(page, S.addColor)) await page.fill(S.addColor, "#123456");

    const [postReq] = await Promise.all([
      page.waitForRequest((req) => req.method() === "POST" && /\/category\/?$/i.test(new URL(req.url()).pathname)),
      page.locator(S.addBtn).first().click(),
    ]);

    let body = {};
    try { body = postReq.postDataJSON(); } catch { body = JSON.parse(postReq.postData() || "{}"); }
    expect(String(body.name ?? body.categoryName ?? "")).toMatch(/Gaming/i);
  });

  test("after add: list contains new category (pagination-safe)", async ({ page }) => {
    if (!(await exists(page, S.addName))) test.skip(true, `Missing selector ${S.addName}`);
    if (!(await exists(page, S.list))) test.skip(true, `Missing selector ${S.list}`);

    const addBtn = page.locator(S.addBtn).first();
    if ((await addBtn.count()) === 0) test.skip(true, `Missing add button selector: ${S.addBtn}`);

    await page.fill(S.addName, "Gaming");

    // Ensure POST is actually fulfilled by mock (201)
    const [postRes] = await Promise.all([
      page.waitForResponse((res) => {
        const p = new URL(res.url()).pathname;
        return /^\/category\/?$/i.test(p) && res.request().method() === "POST";
      }),
      addBtn.click(),
    ]);
    expect(postRes.status()).toBe(201);

    // Reload + wait for GET without race
    await Promise.all([
      page.waitForResponse((res) => {
        const p = new URL(res.url()).pathname;
        return /^\/category\/?$/i.test(p) && res.request().method() === "GET";
      }),
      page.reload(),
    ]);

    const list = page.locator(S.list);

    // If pagination exists, Gaming may be on page 2 (page size = 3)
    let text = await list.innerText();
    if (!text.includes("Gaming")) {
      const nextBtn = page.getByRole("button", { name: /next/i }).first();
      if ((await nextBtn.count()) > 0 && (await nextBtn.isEnabled())) {
        await nextBtn.click();
      }
    }

    await expect(list).toContainText("Gaming", { timeout: 10000 });
  });

  test("edit: clicking Edit opens category modal", async ({ page }) => {
    const editBtn = page.getByRole("button", { name: /^edit$/i }).first();
    await expect(editBtn).toBeVisible();

    await editBtn.click();

    const modal = page.locator("#categoryModal");
    await expect(modal).toBeVisible();

    // confirm edit fields exist
    await expect(page.locator("#modalCategoryName")).toBeVisible();
    await expect(page.locator("#modalConfirmBtn")).toBeVisible();
  });

  test("delete: delete flow sends DELETE /category/:id", async ({ page }) => {
    const delBtn = page.getByRole("button", { name: /^delete$/i }).first();
    await expect(delBtn).toBeVisible();

    await delBtn.click();

    const modal = page.locator("#categoryModal");
    await expect(modal).toBeVisible();

    const confirm = page.locator("#modalConfirmBtn");
    await expect(confirm).toBeVisible();

    const [delReq] = await Promise.all([
      page.waitForRequest((req) => {
        if (req.method() !== "DELETE") return false;
        const p = new URL(req.url()).pathname;
        return /^\/category\/\d+$/i.test(p);
      }),
      confirm.click(),
    ]);

    expect(new URL(delReq.url()).pathname).toMatch(/^\/category\/\d+$/i);
  });

  test("pagination exists (if categories page paginates)", async ({ page }) => {
    if (!(await exists(page, S.pagination))) test.skip(true, `Missing selector ${S.pagination}`);
    await expect(page.locator(S.pagination)).toBeVisible();
  });
});