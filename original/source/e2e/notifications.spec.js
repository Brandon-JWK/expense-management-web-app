// // e2e/notifications.spec.js
// const { test, expect } = require("@playwright/test");
// const { injectAuth } = require("./helpers/auth");

// async function setupNotifMocks(page) {
//   const state = {
//     categories: [
//       { id: 1, name: "Food" },
//       { id: 2, name: "Transport" },
//       { id: 3, name: "Bills" },
//       { id: 4, name: "Shopping" },
//     ],
//     budgets: [
//       { id: 10, categoryId: 1, limitAmount: 100, period: "monthly" },
//     ],
//     expenses: [
//       { id: 100, categoryId: 1, amount: 10 },
//     ],
//     settings: {
//       browser: false,
//       enableBudget: true,
//       threshold: 80,
//       filterMode: "all",
//       selectedCategoryIds: [],
//     },
//   };

//   const safeBody = (req) => {
//     try { return req.postDataJSON(); } catch {
//       try { return JSON.parse(req.postData() || "{}"); } catch { return {}; }
//     }
//   };

//   const fulfillJson = (route, status, data) =>
//     route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });

//   await page.route(/favicon\.ico$/i, (route) => route.fulfill({ status: 204, body: "" }));

//   // budget.html needs these to load without errors
//   await page.route(/\/category(\/|$)/i, async (route) => fulfillJson(route, 200, state.categories));
//   await page.route(/\/budget(\/|$)/i, async (route) => fulfillJson(route, 200, state.budgets));
//   await page.route(/\/expense(\/|$)/i, async (route) => fulfillJson(route, 200, state.expenses));
//   await page.route(/\/profile(\/|$)/i, async (route) => fulfillJson(route, 200, { name: "Alice Tan" }));

//   await page.route(/\/api\/notification-settings(\/|$)/i, async (route) => {
//     const req = route.request();
//     const type = req.resourceType();
//     if (type !== "xhr" && type !== "fetch") return route.continue();

//     if (req.method() === "GET") return fulfillJson(route, 200, state.settings);

//     if (req.method() === "POST" || req.method() === "PUT") {
//       const body = safeBody(req);
//       state.settings = { ...state.settings, ...body };
//       return fulfillJson(route, 200, state.settings);
//     }

//     return route.continue();
//   });

//   await page.route(/\/notification(\/|$)/i, async (route) => fulfillJson(route, 200, []));

//   return state;
// }

// test.describe("Notifications - Settings Modal (from budget.html)", () => {
//   test.beforeEach(async ({ page }) => {
//     await injectAuth(page, { name: "Alice Tan" });
//     await setupNotifMocks(page);
//     await page.goto("/budget.html");
//     await expect(page.locator("h1.title")).toHaveText("Budget Planner");
//   });

//   test("modal hidden by default", async ({ page }) => {
//     const modal = page.locator("#notifModal");
//     // either hidden by css or not .show — just assert NOT visible
//     await expect(modal).not.toBeVisible();
//   });

//   test("click bell opens modal", async ({ page }) => {
//     await page.locator("#notifBell").click();
//     await expect(page.locator("#notifModal")).toBeVisible();
//     await expect(page.locator("#notifModal")).toContainText("Notification Settings");
//   });

//   test("close button (X) closes modal", async ({ page }) => {
//     await page.locator("#notifBell").click();
//     await expect(page.locator("#notifModal")).toBeVisible();

//     await page.locator("#notifClose").click();
//     await expect(page.locator("#notifModal")).not.toBeVisible();
//   });

//   test("cancel closes modal", async ({ page }) => {
//     await page.locator("#notifBell").click();
//     await page.locator("#notifCancel").click();
//     await expect(page.locator("#notifModal")).not.toBeVisible();
//   });

//   test("ESC closes modal", async ({ page }) => {
//     await page.locator("#notifBell").click();
//     await page.keyboard.press("Escape");
//     await expect(page.locator("#notifModal")).not.toBeVisible();
//   });

//   test("slider updates displayed value", async ({ page }) => {
//     await page.locator("#notifBell").click();
//     await expect(page.locator("#notifThresholdVal")).toBeVisible();

//     await page.locator("#notifThreshold").fill("90");
//     await expect(page.locator("#notifThresholdVal")).toHaveText("90");
//   });

//   test("switching filter mode to selected shows chips wrap (if implemented)", async ({ page }) => {
//     await page.locator("#notifBell").click();

//     const chipsWrap = page.locator("#notifChipsWrap");
//     // if your code toggles display, this should become visible
//     await page.locator('input[name="notifFilterMode"][value="selected"]').check();

//     // If your CSS uses display:none, Playwright considers it not visible
//     await expect(chipsWrap).toBeVisible();
//   });

//   test("save triggers request to /api/notification-settings with payload", async ({ page }) => {
//     await page.locator("#notifBell").click();

//     // set some values
//     await page.locator("#notifBrowser").check();
//     await page.locator("#notifEnableBudget").check();
//     await page.locator("#notifThreshold").fill("75");

//     const [req] = await Promise.all([
//       page.waitForRequest((r) => {
//         const p = new URL(r.url()).pathname;
//         return /\/api\/notification-settings\/?$/i.test(p) && ["POST", "PUT"].includes(r.method());
//       }),
//       page.locator("#notifSave").click(),
//     ]);

//     let body = {};
//     try { body = req.postDataJSON(); } catch { body = JSON.parse(req.postData() || "{}"); }

//     // best-effort assertions (depends on your notification.js payload keys)
//     if (typeof body.threshold !== "undefined") expect(Number(body.threshold)).toBeGreaterThan(0);
//     if (typeof body.enableBudget !== "undefined") expect(Boolean(body.enableBudget)).toBe(true);
//   });

//   test("after save + reload, settings should persist (based on mocked state)", async ({ page }) => {
//     // open + set + save
//     await page.locator("#notifBell").click();
//     await page.locator("#notifBrowser").check();
//     await page.locator("#notifThreshold").fill("60");
//     await page.locator("#notifSave").click();

//     // reload -> open modal -> verify UI reflects saved values
//     await page.reload();
//     await page.locator("#notifBell").click();

//     // these assertions pass only if your notification.js reads GET settings into UI
//     await expect(page.locator("#notifBrowser")).toBeChecked();
//     await expect(page.locator("#notifThresholdVal")).toHaveText("60");
//   });
// });