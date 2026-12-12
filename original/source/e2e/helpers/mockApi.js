function json(route, data, status = 200) {
  return route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(data),
  });
}

async function mockApi(page) {
  const categories = [
    { id: 1, name: "Food" },
    { id: 2, name: "Transport" },
    { id: 3, name: "Entertainment" },
  ];

  const budgets = [
    { id: 11, categoryId: 1, limitAmount: 300, period: "monthly" },
    { id: 12, categoryId: 2, limitAmount: 100, period: "weekly" },
    { id: 13, categoryId: 3, limitAmount: 50, period: "daily" },
  ];

  const expenses = [
    { id: 101, categoryId: 1, amount: 20 },
    { id: 102, categoryId: 1, amount: 30 },
    { id: 201, categoryId: 2, amount: 10 },
  ];

  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    // Only intercept your API calls; let static files continue
    const isApi =
      path.startsWith("/category") ||
      path.startsWith("/budget") ||
      path.startsWith("/expense") ||
      path.startsWith("/profile") ||
      path.startsWith("/api/notification-settings") ||
      path.startsWith("/notification");

    if (!isApi) return route.continue();

    // GET
    if (method === "GET" && (path === "/category/" || path === "/category")) return json(route, categories);
    if (method === "GET" && (path === "/budget/" || path === "/budget")) return json(route, budgets);
    if (method === "GET" && (path === "/expense/" || path === "/expense")) return json(route, expenses);
    if (method === "GET" && path === "/profile") return json(route, { name: "Test User" });

    // notifications endpoints (return something harmless)
    if (method === "GET" && path.startsWith("/api/notification-settings")) {
      return json(route, {
        browser: true,
        enableBudget: true,
        threshold: 80,
        filterMode: "all",
        selectedCategoryIds: [],
      });
    }
    if (path.startsWith("/notification")) return json(route, []);

    // PUT /budget/:id (pretend success)
    if (method === "PUT" && path.startsWith("/budget/")) return json(route, { ok: true });

    // DELETE /budget/:id (pretend success)
    if (method === "DELETE" && path.startsWith("/budget/")) return json(route, { ok: true });

    // POST /budget/ (pretend success)
    if (method === "POST" && (path === "/budget/" || path === "/budget")) return json(route, { id: 999 });

    return json(route, { error: "Unhandled mocked route", path, method }, 400);
  });
}

module.exports = { mockApi };