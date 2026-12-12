// const { test, expect } = require('@playwright/test');

// const MOCK_USER = { id: 1, name: 'Alice', email: 'alice@example.com' };
// const MOCK_TOKEN = 'mock-test-token-always-valid';

// const MOCK_SETTINGS = {
//   emailAlerts: true,
//   pushAlerts: true,
//   enabled: true,
//   threshold: 80,
//   allCategories: true,
//   selectedCategories: [],
// };

// async function setupNotificationPage(page) {
//   await page.addInitScript(({ user, token }) => {
//     localStorage.setItem('user', JSON.stringify(user));
//     localStorage.setItem('token', token);
//   }, { user: MOCK_USER, token: MOCK_TOKEN });

//   await page.route('**/js/auth.js', route =>
//     route.fulfill({
//       status: 200,
//       contentType: 'application/javascript',
//       body: `
//         window.AuthService = {
//           requireAuth: function() { return true; },
//           getToken: function() { return localStorage.getItem('token'); },
//           getUser: function() {
//             try { return JSON.parse(localStorage.getItem('user')); } catch(e) { return null; }
//           },
//           logout: function() {
//             localStorage.clear();
//             window.location.href = '/login.html';
//           }
//         };
//       `,
//     })
//   );

//   let savedSettings = { ...MOCK_SETTINGS };

//   await page.route('**/js/api.js', route =>
//     route.fulfill({
//       status: 200,
//       contentType: 'application/javascript',
//       body: `
//         window.API = {
//           get: async function(url) {
//             const response = await fetch(url, {
//               headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
//             });
//             return response.json();
//           },
//           put: async function(url, data) {
//             const response = await fetch(url, {
//               method: 'PUT',
//               headers: {
//                 'Content-Type': 'application/json',
//                 'Authorization': 'Bearer ' + localStorage.getItem('token')
//               },
//               body: JSON.stringify(data)
//             });
//             return response.json();
//           },
//           post: async function(url, data) {
//             const response = await fetch(url, {
//               method: 'POST',
//               headers: {
//                 'Content-Type': 'application/json',
//                 'Authorization': 'Bearer ' + localStorage.getItem('token')
//               },
//               body: JSON.stringify(data)
//             });
//             return response.json();
//           }
//         };
//       `,
//     })
//   );

//   await page.route('**/api/notification-settings/settings', async route => {
//     const method = route.request().method();
//     if (method === 'GET') {
//       return route.fulfill({
//         status: 200,
//         contentType: 'application/json',
//         body: JSON.stringify(savedSettings),
//       });
//     }
//     if (method === 'PUT') {
//       const body = JSON.parse(route.request().postData() || '{}');
//       savedSettings = { ...savedSettings, ...body };
//       return route.fulfill({
//         status: 200,
//         contentType: 'application/json',
//         body: JSON.stringify({ success: true, settings: savedSettings }),
//       });
//     }
//     route.continue();
//   });

//   await page.route('**/api/**', route =>
//     route.fulfill({
//       status: 200,
//       contentType: 'application/json',
//       body: JSON.stringify({ success: true }),
//     })
//   );

//   await page.goto('http://localhost:3000/notification-settings.html', {
//     waitUntil: 'domcontentloaded',
//     timeout: 15000,
//   });
// }

// test.describe('Notification Settings', () => {

//   test.beforeEach(async ({ page }) => {
//     test.setTimeout(60000);
//     await setupNotificationPage(page);
//     await page.waitForSelector('#settingsContent:not(.hidden)', { timeout: 15000 });
//   });

//   test('should display threshold slider', async ({ page }) => {
//     await expect(page.locator('#budgetThreshold')).toBeVisible();
//   });

//   test('should update threshold display when slider moves', async ({ page }) => {
//     const slider = page.locator('#budgetThreshold');
//     const display = page.locator('#thresholdValue');
//     await slider.fill('90');
//     await slider.dispatchEvent('input');
//     await expect(display).toHaveText('90%');
//   });

//   test('should display all 9 category buttons', async ({ page }) => {
//     const btns = page.locator('button[data-category]');
//     await expect(btns).toHaveCount(9);
//   });

//   test('should disable categories when "All Categories" selected', async ({ page }) => {
//     await page.locator('input[value="selected"]').click();
//     await expect(page.locator('.category-btn').first()).not.toHaveClass(/disabled/);
//     await page.locator('input[value="all"]').click();
//     await expect(page.locator('.category-btn').first()).toHaveClass(/disabled/);
//   });

//   test('should navigate to dashboard after save', async ({ page }) => {
//     await page.click('#saveBtn');
//     await page.waitForURL('**/dashboard.html', { timeout: 10000 });
//     expect(page.url()).toContain('dashboard.html');
//   });
// });