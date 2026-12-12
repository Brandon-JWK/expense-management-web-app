const { test, expect } = require('@playwright/test');

// Auth is purely localStorage-based in feedback.html (no server auth check)
// so addInitScript is sufficient — no page.route needed for auth
const MOCK_USER = { id: 1, name: 'Alice', email: 'alice@example.com' };
const MOCK_TOKEN = 'mock-test-token-always-valid';

// feedback.html calls GET /api/feedback and expects { data: [...] }
// It always POSTs (never PUTs) — edit vs create is determined by the hidden #editId field
// It shows item.display_name in the list (not user.name)

async function setupFeedbackPage(page) {
  // Inject localStorage BEFORE page loads — this is all feedback.html checks for auth
  await page.addInitScript(({ user, token }) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  }, { user: MOCK_USER, token: MOCK_TOKEN });

  // In-memory store so create/edit/delete chain works correctly
  let feedbackStore = [];
  let nextId = 100;

  // Mock GET /api/feedback — returns { data: [...] } as the page expects
  await page.route('**/api/feedback', async route => {
    const method = route.request().method();

    if (method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: feedbackStore }),
      });
    }

    if (method === 'POST') {
      const body = JSON.parse(route.request().postData() || '{}');

      // If id is present it's an edit (the page sends id in the payload)
      if (body.id) {
        feedbackStore = feedbackStore.map(f =>
          String(f.id) === String(body.id)
            ? { ...f, title: body.title, comment: body.comment, rating: body.rating }
            : f
        );
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Feedback updated!' }),
        });
      }

      // New feedback
      const newItem = {
        id: nextId++,
        title: body.title,
        comment: body.comment,
        rating: body.rating || 4,
        isAnonymous: body.isAnonymous || false,
        user_id: body.isAnonymous ? null : MOCK_USER.id,
        display_name: body.isAnonymous ? 'Anonymous User' : MOCK_USER.name,
        createdAt: new Date().toISOString(),
      };
      feedbackStore.push(newItem);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Feedback submitted!' }),
      });
    }

    route.continue();
  });

  // Mock DELETE /api/feedback/:id
  await page.route('**/api/feedback/*', async route => {
    const method = route.request().method();
    if (method === 'DELETE') {
      const url = route.request().url();
      const idMatch = url.match(/\/api\/feedback\/(\d+)/);
      const id = idMatch ? parseInt(idMatch[1]) : null;
      feedbackStore = feedbackStore.filter(f => f.id !== id);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    }
    route.continue();
  });

  await page.goto('http://localhost:3000/feedback.html', {
    waitUntil: 'networkidle',
    timeout: 15000,
  });

  await expect(page).toHaveURL(/feedback\.html/);
}

test.describe('Feedback Feature', () => {

  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await setupFeedbackPage(page);
  });

  test('should allow a user to submit, edit, and delete feedback', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // ── CREATE ──────────────────────────────────────────────────────────────
    await page.click('.star[data-rating="4"]');
    await page.fill('#title', 'Playwright Test');
    await page.fill('#comment', 'This is a test comment that is long enough.');

    // The page always POSTs — wait for the POST response
    const postResponsePromise = page.waitForResponse(
      res => res.url().includes('/api/feedback') && res.request().method() === 'POST',
      { timeout: 10000 }
    );
    await page.click('#submitBtn');
    const postResponse = await postResponsePromise;
    expect(postResponse.status()).toBe(201);

    // After submit the page calls loadFeedback() which does GET /api/feedback
    // Wait for the new item to appear in the list
    const list = page.locator('#feedbackList');
    await expect(list.locator('.feedback-item', { hasText: 'Playwright Test' }))
      .toBeVisible({ timeout: 5000 });

    // ── EDIT ────────────────────────────────────────────────────────────────
    // Click the Edit button on the item we just created
    const feedbackItem = page.locator('.feedback-item').filter({ hasText: 'Playwright Test' });
    await feedbackItem.locator('.btn-edit').first().click();

    // setEdit() populates the form — verify title is populated
    await expect(page.locator('#title')).toHaveValue('Playwright Test', { timeout: 3000 });
    await page.fill('#title', 'Updated by Playwright');

    // Submit again — same POST endpoint but with id in payload (edit mode)
    const editResponsePromise = page.waitForResponse(
      res => res.url().includes('/api/feedback') && res.request().method() === 'POST',
      { timeout: 10000 }
    );
    await page.click('#submitBtn');
    const editResponse = await editResponsePromise;
    expect(editResponse.status()).toBe(200);

    await expect(list.locator('.feedback-item', { hasText: 'Updated by Playwright' }))
      .toBeVisible({ timeout: 5000 });

    // ── DELETE ──────────────────────────────────────────────────────────────
    const updatedItem = page.locator('.feedback-item').filter({ hasText: 'Updated by Playwright' });

    page.once('dialog', dialog => {
      expect(dialog.type()).toBe('confirm');
      dialog.accept();
    });

    const deleteResponsePromise = page.waitForResponse(
      res => res.url().includes('/api/feedback') && res.request().method() === 'DELETE',
      { timeout: 10000 }
    );
    await updatedItem.locator('.btn-delete').first().click();
    await deleteResponsePromise;

    await expect(list.locator('.feedback-item', { hasText: 'Updated by Playwright' }))
      .toHaveCount(0, { timeout: 5000 });
  });

  test('should allow anonymous submission', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    await page.click('.star[data-rating="5"]');
    await page.fill('#title', 'Secret Feedback');
    await page.fill('#comment', 'This comment should stay anonymous.');
    // The checkbox label is "Confirm post" — but the id is #isAnonymous
    await page.check('#isAnonymous');

    const responsePromise = page.waitForResponse(
      res => res.url().includes('/api/feedback') && res.request().method() === 'POST',
      { timeout: 10000 }
    );
    await page.click('#submitBtn');
    const postResponse = await responsePromise;
    expect(postResponse.status()).toBe(201);

    const list = page.locator('#feedbackList');
    // display_name is "Anonymous User" when isAnonymous is true
    await expect(list.locator('.feedback-item', { hasText: 'Anonymous User' }))
      .toBeVisible({ timeout: 5000 });
    await expect(list).toContainText('Secret Feedback');
  });
});
