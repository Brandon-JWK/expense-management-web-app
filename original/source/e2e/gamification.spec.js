// import { test, expect } from '@playwright/test';

// // =========================================================
// // GAMIFICATION INTEGRATION TESTS
// // These tests hit the REAL server with NO mocking.
// // They verify that the frontend and backend work together.
// // =========================================================

// const BASE_URL = 'http://localhost:3000';

// // Test user credentials - must exist in your test DB
// const TEST_USER = {
//   email: 'alice@example.com',
//   password: 'Alice123'
// };

// // Helper: log in via the real API and return token + user
// async function loginAndGetToken() {
//   const res = await fetch(`${BASE_URL}/auth/login`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(TEST_USER)
//   });

//   if (!res.ok) {
//     throw new Error(`Login failed: ${res.status}. Make sure test DB has alice@example.com.`);
//   }

//   return res.json(); // { token, user }
// }

// // Helper: inject real token into browser localStorage
// async function injectRealAuth(page) {
//   const { token, user } = await loginAndGetToken();

//   await page.addInitScript(({ user, token }) => {
//     localStorage.setItem('user', JSON.stringify(user));
//     localStorage.setItem('token', token);
//   }, { user, token });

//   return { token, user };
// }

// // =========================================================
// // API-LEVEL INTEGRATION TESTS (no browser needed)
// // These verify the backend endpoints return real data
// // =========================================================

// test.describe('Gamification API Integration', () => {

//   let token;

//   test.beforeAll(async () => {
//     const data = await loginAndGetToken();
//     token = data.token;
//   });

//   test('GET /gamification/profile returns valid structure from real DB', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/profile`, {
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const data = await res.json();

//     // Verify the real response has the expected shape
//     expect(data).toHaveProperty('level');
//     expect(data).toHaveProperty('totalPoints');
//     expect(data).toHaveProperty('currentStreak');
//     expect(data).toHaveProperty('badges');
//     expect(data).toHaveProperty('achievements');
//     expect(typeof data.level).toBe('number');
//     expect(typeof data.totalPoints).toBe('number');
//   });

//   test('GET /gamification/badges returns array from real DB', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/badges`, {
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const badges = await res.json();

//     expect(Array.isArray(badges)).toBe(true);

//     if (badges.length > 0) {
//       const badge = badges[0];
//       expect(badge).toHaveProperty('id');
//       expect(badge).toHaveProperty('name');
//       expect(badge).toHaveProperty('isEarned');
//       expect(typeof badge.isEarned).toBe('boolean');
//     }
//   });

//   test('GET /gamification/achievements returns array from real DB', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/achievements`, {
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const achievements = await res.json();
//     expect(Array.isArray(achievements)).toBe(true);

//     if (achievements.length > 0) {
//       const a = achievements[0];
//       expect(a).toHaveProperty('id');
//       expect(a).toHaveProperty('targetValue');
//       expect(a).toHaveProperty('currentProgress');
//       expect(a).toHaveProperty('progressPercentage');
//       // Verify the data transformation is correct
//       expect(a.progressPercentage).toBe(
//         Math.min(100, (a.currentProgress / a.targetValue) * 100)
//       );
//     }
//   });

//   test('GET /gamification/leaderboard returns ranked data from real DB', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/leaderboard`, {
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const data = await res.json();
//     expect(data).toHaveProperty('leaderboard');
//     expect(data).toHaveProperty('currentUserRank');
//     expect(data).toHaveProperty('totalUsers');
//     expect(Array.isArray(data.leaderboard)).toBe(true);

//     // Verify ranks are sequential
//     data.leaderboard.forEach((entry, index) => {
//       expect(entry.rank).toBe(index + 1);
//     });
//   });

//   test('GET /gamification/points/history returns point history from real DB', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/points/history`, {
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const history = await res.json();
//     expect(Array.isArray(history)).toBe(true);
//   });

//   test('Unauthenticated request to /gamification/profile returns 401 or 403', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/profile`);
//     expect([401, 403]).toContain(res.status);
//   });

//   test('POST /gamification/check updates badges/achievements and returns fresh data', async () => {
//     const res = await fetch(`${BASE_URL}/gamification/check`, {
//       method: 'POST',
//       headers: { Authorization: `Bearer ${token}` }
//     });

//     expect(res.status).toBe(200);

//     const data = await res.json();
//     expect(data.success).toBe(true);
//     expect(data).toHaveProperty('data');
//     expect(data.data).toHaveProperty('level');
//   });

// });

// // =========================================================
// // FRONTEND + BACKEND INTEGRATION TEST (full stack)
// // Browser loads the real page, calls the real API
// // =========================================================

// test.describe('Badges Page Full-Stack Integration', () => {

//   test('badges page loads real data from backend and renders it', async ({ page }) => {
//     // Use real login - no mocking at all
//     await injectRealAuth(page);

//     await page.goto(`${BASE_URL}/badges.html`);

//     // Wait for the page to actually fetch and render data from the real API
//     await page.waitForSelector('#userLevel', { timeout: 10000 });

//     // The level should be a real number from the DB, not an empty string
//     await page.waitForFunction(
//       () => {
//         const level = document.getElementById('userLevel')?.textContent;
//         return level && level.trim() !== '' && level !== '0';
//       },
//       { timeout: 8000 }
//     );

//     const level = await page.textContent('#userLevel');
//     expect(Number(level)).toBeGreaterThanOrEqual(1);

//     const points = await page.textContent('#totalPoints');
//     expect(Number(points)).toBeGreaterThanOrEqual(0);
//   });

//   test('theme toggle persists to real backend and reloads correctly', async ({ page }) => {
//     await injectRealAuth(page);
//     await page.goto(`${BASE_URL}/badges.html`);

//     await page.waitForSelector('#themeToggle');

//     // Get initial theme from the real backend
//     const initialTheme = await page.getAttribute('html', 'data-theme');

//     // Toggle - this should call PUT /profile/preferences on the real server
//     await page.click('#themeToggle');

//     await page.waitForFunction(
//       (initial) => document.documentElement.getAttribute('data-theme') !== initial,
//       initialTheme,
//       { timeout: 5000 }
//     );

//     const newTheme = await page.getAttribute('html', 'data-theme');
//     expect(newTheme).not.toBe(initialTheme);

//     // Reload and verify the theme persisted in the real DB
//     await page.reload();
//     await page.waitForSelector('#themeToggle');

//     // Wait for the backend preference to load and be applied to the DOM
//     await page.waitForFunction(
//       (expected) => document.documentElement.getAttribute('data-theme') === expected,
//       newTheme,
//       { timeout: 8000 }
//     );

//     const reloadedTheme = await page.getAttribute('html', 'data-theme');
//     expect(reloadedTheme).toBe(newTheme);

//     // Clean up - toggle back to original
//     await page.click('#themeToggle');
//     await page.waitForTimeout(500);
//   });

// });