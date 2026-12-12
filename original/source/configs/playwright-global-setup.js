const { chromium } = require('@playwright/test');
const { execSync } = require('child_process');
const fetch = globalThis.fetch;
if (!fetch) throw new Error('fetch is not available. Use Node 18+ or install node-fetch@2.');

module.exports = async () => {
  // --- 1. Reset test DB ---
  console.log('Resetting test database...');
  execSync('npx prisma migrate reset --force', { stdio: 'inherit' });

  // --- 2. Log in via API using existing user ---
  console.log('Logging in via API...');
  const loginRes = await fetch('http://localhost:3000/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alice@example.com',
      password: 'password123',
    }),
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed with status ${loginRes.status}`);
  }

  const data = await loginRes.json();
  console.log('Login successful, saving auth state...');

  // --- 3. Save auth state for Playwright tests ---
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.addInitScript(({ user, token }) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  }, { user: data.user, token: data.token });

  await page.context().storageState({ path: 'auth.json' });
  await browser.close();

  console.log('Global setup complete!');
};
