// helpers.js
// NOTE: The recommended approach is now addInitScript (see all spec files).
// This file is kept for backward compatibility only.

const BASE_URL = 'http://localhost:3000';

const TEST_USER = {
  email: 'alice@example.com',
  password: 'Alice123',
};

// Shared auth payload — use with page.addInitScript() instead of loginUser()
// ⚠️  Replace the token if it has expired.
const AUTH = {
  user: { id: 1, name: 'Alice', email: 'alice@example.com' },
  token:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3Njg3NDU1ODgsImV4cCI6MTc2OTM1MDM4OH0.HzUs2AYQxED8GGKbzX-A3_nvn7Akl1DOiqg7LUHKbik',
};

/**
 * Preferred auth helper — injects token into localStorage before page load.
 * Usage in beforeEach:
 *
 *   await injectAuth(page);
 *   await page.goto(`${BASE_URL}/some-page.html`);
 */
async function injectAuth(page) {
  await page.addInitScript(({ user, token }) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  }, AUTH);
}

module.exports = { BASE_URL, TEST_USER, AUTH, injectAuth };
