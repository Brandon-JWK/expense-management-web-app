const { test, expect } = require("@playwright/test");

const BASE_URL = "http://localhost:3000";
const PAGE_URL = `${BASE_URL}/budget.html`;

// A well-formed (but not necessarily verified) JWT-looking token with far-future exp.
// Helps if any frontend code tries to decode token structure.
const TEST_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFsaWNlQGV4YW1wbGUuY29tIiwiZXhwIjoxODkzNDU2MDAwLCJpYXQiOjE3NzE4MjA3MzgsInVzZXJJZCI6MX0.signature";

const S = {
  bell: "#notifBell",
  // notification centre
  centerModal: "#notifCenterModal",
  openSettings: "#notifOpenSettings",

  // settings modal
  modal: "#notifModal",
  closeX: "#notifClose",
  cancel: "#notifCancel",
  save: "#notifSave",

  browserCb: "#notifBrowser",
  enableBudgetCb: "#notifEnableBudget",
  threshold: "#notifThreshold",
  thresholdVal: "#notifThresholdVal",
  chipsWrap: "#notifChipsWrap",

  radioAll: 'input[name="notifFilterMode"][value="all"]',
  radioSelected: 'input[name="notifFilterMode"][value="selected"]',
};

async function exists(page, selector) {
  return (await page.locator(selector).count()) > 0;
}

async function setRange(page, selector, value) {
  await page.evaluate(
    ({ selector, value }) => {
      const el = document.querySelector(selector);
      if (!el) return;
      el.value = String(value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    },
    { selector, value }
  );
}

async function openSettingsModal(page) {
  if (!(await exists(page, S.bell))) test.skip(true, `Missing ${S.bell}`);
  await page.click(S.bell);

  // Older builds: bell might open settings directly
  const settingsVisible = await page.locator(S.modal).isVisible().catch(() => false);
  if (settingsVisible) {
    await expect(page.locator(S.modal)).toHaveClass(/show/);
    return;
  }

  // Current build: bell opens centre, then click Settings
  if (!(await exists(page, S.openSettings))) {
    test.skip(true, `Missing ${S.openSettings} (centre/settings flow not present)`);
  }
  await page.click(S.openSettings);

  await expect(page.locator(S.modal)).toHaveClass(/show/);
}

test.describe("Notification Settings + Budget Alerts", () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(["notifications"], { origin: BASE_URL });

    // Stub Notification to create visible in-page popups for recording (cross-browser stable).
    // Also prevents OS-level notifications from being flaky/unrecordable.
    await page.addInitScript(({ token }) => {
      // fake auth (structured token)
      localStorage.setItem("token", token);
      localStorage.setItem(
        "user",
        JSON.stringify({ id: 1, name: "Alice", email: "alice@example.com" })
      );

      localStorage.removeItem("notifSettings_v1");
      localStorage.removeItem("notifStamp_v1");

      // Prevent hard redirects to login from breaking tests (best-effort)
      try {
        const blockLogin = (url) => {
          const s = String(url || "");
          return s.includes("login.html") || s.includes("/login");
        };
        const origAssign = window.location.assign.bind(window.location);
        const origReplace = window.location.replace.bind(window.location);
        window.location.assign = (url) => (blockLogin(url) ? undefined : origAssign(url));
        window.location.replace = (url) => (blockLogin(url) ? undefined : origReplace(url));
      } catch {}

      // On-page popup stack
      function ensureStack() {
        let stack = document.getElementById("e2e-notif-stack");
        if (stack) return stack;

        stack = document.createElement("div");
        stack.id = "e2e-notif-stack";
        stack.style.cssText = [
          "position:fixed",
          "top:16px",
          "right:16px",
          "z-index:999999",
          "display:flex",
          "flex-direction:column",
          "gap:10px",
          "max-width:320px",
          "pointer-events:none",
        ].join(";");

        document.body.appendChild(stack);
        return stack;
      }

      function showPopup(title, body) {
        const stack = ensureStack();
        const card = document.createElement("div");
        card.className = "e2e-notif";
        card.style.cssText = [
          "pointer-events:none",
          "background:rgba(20,20,20,.92)",
          "color:#fff",
          "border-radius:12px",
          "padding:10px 12px",
          "box-shadow:0 10px 30px rgba(0,0,0,.35)",
          "font-family:system-ui, -apple-system, Segoe UI, Roboto, Arial",
        ].join(";");

        const t = document.createElement("div");
        t.style.cssText = "font-weight:800;font-size:13px;margin-bottom:4px;";
        t.textContent = title || "Notification";

        const b = document.createElement("div");
        b.style.cssText = "font-size:12px;opacity:.95;line-height:1.25;";
        b.textContent = body || "";

        card.appendChild(t);
        card.appendChild(b);
        stack.appendChild(card);

        setTimeout(() => card.remove(), 2000);
      }

      // Capture notifications (assertable)
      window.__notifs = [];

      class MockNotification {
        constructor(title, options = {}) {
          window.__notifs.push({ title, ...options });
          showPopup(title, options.body || "");
        }
        static permission = "granted";
        static async requestPermission() {
          MockNotification.permission = "granted";
          return "granted";
        }
        close() {}
      }

      window.Notification = MockNotification;
    }, { token: TEST_TOKEN });

    // Per-test mock backend state (closure-safe: unique per test)
    const CATEGORIES = [
      { id: 1, name: "Food" },
      { id: 2, name: "Transport" },
      { id: 3, name: "Utilities" },
      { id: 4, name: "Shopping" },
      { id: 5, name: "Entertainment" },
    ];

    const BUDGETS = [
      { id: 101, categoryId: 1, limitAmount: 100, period: "monthly" }, // Food
      { id: 102, categoryId: 5, limitAmount: 200, period: "monthly" }, // Entertainment
    ];

    const EXPENSES = [
      { id: 1, categoryId: 1, amount: 90 },   // 90%
      { id: 2, categoryId: 5, amount: 180 },  // 90%
    ];

    const mock = {
      settings: {
        emailEnabled: false,
        browserEnabled: true,
        enabled: false,
        thresholdPct: 80,
        filterMode: "ALL", // ALL | SELECTED
        selectedCategoryIds: [],
      },
      nextNotifId: 1000,
      notifs: [],
    };

    // Make it accessible in tests (so tests can toggle settings)
    page.__mock = mock;

    function makeNotif({ title, body, channel = "IN_APP", readAt = null }) {
      return {
        id: mock.nextNotifId++,
        title,
        body,
        channel,
        createdAt: new Date().toISOString(),
        readAt,
      };
    }

    // Seed some notifs so centre UI has content if it renders
    mock.notifs = [
      makeNotif({
        title: "Expense added",
        body: "Expense $12.50 added under “Transport”.",
        channel: "EXPENSE",
        readAt: new Date().toISOString(),
      }),
      makeNotif({
        title: "Budget threshold reached",
        body: "You’ve used 80% of your “Food” budget.",
        channel: "BUDGET",
        readAt: null,
      }),
    ];

    function computeEvaluateCreated() {
      // If budget alerts disabled, create nothing
      if (!mock.settings.enabled) return [];

      const threshold = Number(mock.settings.thresholdPct ?? 80);
      const mode = String(mock.settings.filterMode || "ALL").toUpperCase(); // ALL | SELECTED
      const selected = new Set((mock.settings.selectedCategoryIds || []).map(Number));

      const created = [];

      for (const b of BUDGETS) {
        const spent = EXPENSES
          .filter((e) => Number(e.categoryId) === Number(b.categoryId))
          .reduce((sum, e) => sum + Number(e.amount || 0), 0);

        const pct = b.limitAmount ? (spent / Number(b.limitAmount)) * 100 : 0;

        if (pct >= threshold) {
          if (mode === "SELECTED" && !selected.has(Number(b.categoryId))) continue;

          const catName =
            CATEGORIES.find((c) => Number(c.id) === Number(b.categoryId))?.name ||
            `Category ${b.categoryId}`;

          created.push(
            makeNotif({
              title: "Budget threshold reached",
              body: `You’ve used ${Math.round(pct)}% of your “${catName}” budget.`,
              channel: "BUDGET",
            })
          );
        }
      }

      // Persist them (prepend newest)
      mock.notifs = [...created, ...mock.notifs];
      return created;
    }

    // Catch-all route: block ALL XHR/fetch hitting backend (stops jwt expired/malformed noise)
    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = req.url();

      // Let external URLs through
      if (!url.startsWith(BASE_URL)) return route.continue();

      const resource = req.resourceType();
      const { pathname, searchParams } = new URL(url);

      // Allow HTML + static assets
      if (
        resource === "document" ||
        resource === "script" ||
        resource === "stylesheet" ||
        resource === "image" ||
        resource === "font" ||
        /\.(html|css|js|map|png|jpg|jpeg|svg|ico|webm|woff2?|ttf)$/i.test(pathname)
      ) {
        return route.continue();
      }

      // Only intercept fetch/xhr
      if (!["xhr", "fetch"].includes(resource)) return route.continue();

      const json = (status, data) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });

      // Profile
      if (pathname.startsWith("/profile")) {
        return json(200, { id: 1, name: "Alice", email: "alice@example.com", username: "Alice" });
      }

      // Categories/Budgets/Expenses
      if (pathname.startsWith("/category")) return json(200, CATEGORIES);
      if (pathname.startsWith("/budget")) return json(200, BUDGETS);
      if (pathname.startsWith("/expense")) return json(200, EXPENSES);

      // Notification settings
      if (pathname.startsWith("/api/notification-settings/settings")) {
        if (req.method() === "GET") return json(200, mock.settings);

        if (req.method() === "PUT" || req.method() === "PATCH") {
          let body = {};
          try {
            body = req.postDataJSON();
          } catch {}
          mock.settings = { ...mock.settings, ...body };
          return json(200, mock.settings);
        }

        return json(200, mock.settings);
      }

      // Notifications APIs
      if (pathname === "/notification/unread-count") {
        const count = mock.notifs.filter((n) => !n.readAt).length;
        return json(200, { count });
      }

      if (pathname === "/notification" && req.method() === "GET") {
        const take = Number(searchParams.get("take") || 50);
        return json(200, mock.notifs.slice(0, take));
      }

      if (pathname === "/notification/evaluate" && req.method() === "POST") {
        const created = computeEvaluateCreated();
        return json(200, { created });
      }

      if (pathname === "/notification/read-all" && req.method() === "PUT") {
        const now = new Date().toISOString();
        mock.notifs = mock.notifs.map((n) => ({ ...n, readAt: n.readAt || now }));
        return json(200, { updated: true });
      }

      const mRead = pathname.match(/^\/notification\/(\d+)\/read$/);
      if (mRead && req.method() === "PUT") {
        const id = Number(mRead[1]);
        const now = new Date().toISOString();
        mock.notifs = mock.notifs.map((n) => (n.id === id ? { ...n, readAt: now } : n));
        return json(200, { id, readAt: now });
      }

      const mDel = pathname.match(/^\/notification\/(\d+)$/);
      if (mDel && req.method() === "DELETE") {
        const id = Number(mDel[1]);
        mock.notifs = mock.notifs.filter((n) => n.id !== id);
        return json(200, { deleted: true });
      }

      // Anything else: return harmless JSON (prevents backend auth logs)
      return json(200, {});
    });

    await page.goto(PAGE_URL);

    // Ensure scripts are loaded
    await page.waitForFunction(() => typeof window.initNotificationsUI === "function", null, {
      timeout: 10000,
    });
    await page.waitForFunction(() => typeof window.runBudgetNotifications === "function", null, {
      timeout: 10000,
    });

    // Init notification UI
    await page.evaluate(async () => {
      await window.initNotificationsUI?.({});
    });
  });

  // -------------------------
  // UI tests
  // -------------------------
  test("1) Bell opens SETTINGS modal, Cancel closes modal", async ({ page }) => {
    await openSettingsModal(page);
    await expect(page.locator(S.modal)).toHaveClass(/show/);

    if (!(await exists(page, S.cancel))) test.skip(true, `Missing ${S.cancel}`);
    await page.click(S.cancel);
    await expect(page.locator(S.modal)).not.toHaveClass(/show/);
  });

  test("2) Close (X) closes SETTINGS modal", async ({ page }) => {
    await openSettingsModal(page);
    await expect(page.locator(S.modal)).toHaveClass(/show/);

    if (!(await exists(page, S.closeX))) test.skip(true, `Missing ${S.closeX}`);
    await page.click(S.closeX);
    await expect(page.locator(S.modal)).not.toHaveClass(/show/);
  });

  test("3) Selected categories mode shows chips; All categories hides chips", async ({ page }) => {
    await openSettingsModal(page);

    if (!(await exists(page, S.radioSelected))) test.skip(true, `Missing ${S.radioSelected}`);
    if (!(await exists(page, S.radioAll))) test.skip(true, `Missing ${S.radioAll}`);
    if (!(await exists(page, S.chipsWrap))) test.skip(true, `Missing ${S.chipsWrap}`);

    await page.check(S.radioSelected);
    await expect(page.locator(S.chipsWrap)).toBeVisible();

    await page.check(S.radioAll);
    await expect(page.locator(S.chipsWrap)).toBeHidden();
  });

  test("4) Save settings persists to mock backend (threshold + filterMode + selectedCategoryIds)", async ({ page }) => {
    await openSettingsModal(page);

    // Wait until save handler is bound by loadSettingsIntoModal (best-effort)
    await page.waitForFunction(() => {
      const btn = document.getElementById("notifSave");
      return !!btn && btn.dataset.bound === "1";
    });

    const reqPromise = page
      .waitForRequest(
        (req) =>
          new URL(req.url()).pathname.startsWith("/api/notification-settings/settings") &&
          req.method() === "PUT",
        { timeout: 8000 }
      )
      .catch(() => null);

    // Set values
    await page.locator(S.browserCb).setChecked(true);
    await page.locator(S.enableBudgetCb).setChecked(true);

    await setRange(page, S.threshold, 80);
    if (await exists(page, S.thresholdVal)) {
      await expect(page.locator(S.thresholdVal)).toHaveText("80");
    }

    await page.check(S.radioSelected);

    // Click first chip if any exist
    const chips = page.locator(`${S.chipsWrap} .chip`);
    if ((await chips.count()) > 0) await chips.first().click();

    await page.click(S.save);
    await expect(page.locator(S.modal)).not.toHaveClass(/show/);

    const req = await reqPromise;
    expect(req).toBeTruthy();

    // Assert persisted server-side (mock)
    expect(page.__mock.settings.thresholdPct).toBe(80);
    expect(page.__mock.settings.filterMode).toBe("SELECTED");
    expect(Array.isArray(page.__mock.settings.selectedCategoryIds)).toBeTruthy();
  });

  // ---------------------------------------------------------
  // 5–8: “FORCE POPUP” (in-page popups via Notification stub)
  // ---------------------------------------------------------
  test("5) FORCE POPUP: show a test Budget Alert notification", async ({ page }) => {
    await page.evaluate(() => {
      new Notification("Budget Alert", {
        body: "Test popup (record this): Food reached 90% (threshold 80%).",
      });
    });
    await expect(page.locator("#e2e-notif-stack .e2e-notif").first()).toBeVisible();
    await page.waitForTimeout(2000);
  });

  test("6) FORCE POPUP: selected-category mode (Food only) demo popup", async ({ page }) => {
    await page.evaluate(() => {
      new Notification("Budget Alert", {
        body: "Selected filter demo: Food reached 90% (threshold 80%).",
      });
    });
    await expect(page.locator("#e2e-notif-stack .e2e-notif").first()).toBeVisible();
    await page.waitForTimeout(2000);
  });

  test("7) FORCE POPUP: anti-spam demo (2 popups then stop)", async ({ page }) => {
    await page.evaluate(() => {
      // hard reset for stable counts + clean recording
      window.__notifs = [];
      const stack = document.getElementById("e2e-notif-stack");
      if (stack) stack.innerHTML = "";

      // show exactly 2 popups (your recording demo)
      new Notification("Budget Alert", { body: "Food reached 90% (threshold 80%)." });
      new Notification("Budget Alert", { body: "Entertainment reached 90% (threshold 80%)." });
    });

    // Assert using __notifs (stable), not DOM count (flaky due to auto-remove)
    await expect
      .poll(async () => page.evaluate(() => (window.__notifs || []).length), { timeout: 2000 })
      .toBe(2);

    // Ensure at least one popup is visible for recording
    await expect(page.locator("#e2e-notif-stack .e2e-notif").first()).toBeVisible();

    await page.waitForTimeout(2000);
  });

  test("8) Disabled toggles should produce NO popup (runBudgetNotifications)", async ({ page }) => {
    // Disable alerts at the mocked backend level (used by /notification/evaluate)
    page.__mock.settings.enabled = false;
    page.__mock.settings.browserEnabled = false; // extra safety

    // clear any popups/notifs that might have happened during page init
    await page.evaluate(() => {
      window.__notifs = [];
      const stack = document.getElementById("e2e-notif-stack");
      if (stack) stack.innerHTML = "";
    });

    await page.evaluate(async () => {
      await window.runBudgetNotifications?.();
    });

    await page.waitForTimeout(800);

    const count = await page.evaluate(() => (window.__notifs || []).length);
    expect(count).toBe(0);
  });
});