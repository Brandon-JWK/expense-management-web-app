import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

const MOCK_USER = { id: 1, name: 'Alice', email: 'alice@example.com', username: 'Alice' };

const MOCK_GAMIFICATION_PROFILE = {
  level: 5,
  totalPoints: 450,
  currentStreak: 7,
  longestStreak: 15,
  levelProgress: {
    current: 400,
    next: 500,
    progress: 50,
    pointsToNext: 50
  },
  badges: {
    earned: [
      {
        id: 1,
        name: "First Steps",
        description: "Track expenses for 3 days in a row",
        icon: "🌱",
        category: "streak",
        tier: "bronze",
        pointValue: 10,
        rarity: "common",
        earnedAt: "2024-01-03T00:00:00.000Z"
      },
      {
        id: 2,
        name: "Getting Consistent",
        description: "Track expenses for 7 days in a row",
        icon: "📊",
        category: "streak",
        tier: "silver",
        pointValue: 25,
        rarity: "common",
        earnedAt: "2024-01-07T00:00:00.000Z"
      }
    ],
    total: 24,
    completion: 8
  },
  achievements: {
    all: [
      {
        id: 1,
        name: "Expense Tracker Novice",
        description: "Log your first 25 expenses",
        icon: "📱",
        category: "expense_tracking",
        targetValue: 25,
        criteriaType: "expense_count",
        pointReward: 20,
        currentProgress: 25,
        isCompleted: true,
        completedAt: "2024-01-05T00:00:00.000Z",
        progressPercentage: 100
      },
      {
        id: 2,
        name: "Expense Tracker Expert",
        description: "Log 250 expenses",
        icon: "📊",
        category: "expense_tracking",
        targetValue: 250,
        criteriaType: "expense_count",
        pointReward: 100,
        currentProgress: 150,
        isCompleted: false,
        completedAt: null,
        progressPercentage: 60
      }
    ],
    total: 7,
    completed: 1,
    completion: 14
  },
  recentActivity: [
    {
      id: 1,
      userId: 1,
      points: 25,
      reason: "badge_earned",
      description: "Earned badge: Getting Consistent",
      createdAt: "2024-01-07T00:00:00.000Z"
    },
    {
      id: 2,
      userId: 1,
      points: 20,
      reason: "achievement_completed",
      description: "Completed: Expense Tracker Novice",
      createdAt: "2024-01-05T00:00:00.000Z"
    }
  ]
};

const MOCK_ALL_BADGES = [
  {
    id: 1,
    name: "First Steps",
    description: "Track expenses for 3 days in a row",
    icon: "🌱",
    category: "streak",
    tier: "bronze",
    pointValue: 10,
    rarity: "common",
    criteria: { type: "streak", value: 3 },
    isEarned: true,
    earnedAt: "2024-01-03T00:00:00.000Z"
  },
  {
    id: 2,
    name: "Getting Consistent",
    description: "Track expenses for 7 days in a row",
    icon: "📊",
    category: "streak",
    tier: "silver",
    pointValue: 25,
    rarity: "common",
    criteria: { type: "streak", value: 7 },
    isEarned: true,
    earnedAt: "2024-01-07T00:00:00.000Z"
  },
  {
    id: 3,
    name: "Habit Former",
    description: "Track expenses for 30 days in a row",
    icon: "🔥",
    category: "streak",
    tier: "gold",
    pointValue: 100,
    rarity: "rare",
    criteria: { type: "streak", value: 30 },
    isEarned: false,
    earnedAt: null
  },
  {
    id: 5,
    name: "Penny Pincher",
    description: "Save 10% of your income",
    icon: "🪙",
    category: "savings",
    tier: "bronze",
    pointValue: 15,
    rarity: "common",
    criteria: { type: "savings_rate", value: 10 },
    isEarned: false,
    earnedAt: null
  },
  {
    id: 9,
    name: "Budget Beginner",
    description: "Stay within budget for 1 week",
    icon: "📋",
    category: "budget",
    tier: "bronze",
    pointValue: 20,
    rarity: "common",
    criteria: { type: "budget_adherence_days", value: 7 },
    isEarned: false,
    earnedAt: null
  },
  {
    id: 12,
    name: "Getting Started",
    description: "Log your first 10 expenses",
    icon: "🎬",
    category: "milestone",
    tier: "bronze",
    pointValue: 10,
    rarity: "common",
    criteria: { type: "expense_count", value: 10 },
    isEarned: true,
    earnedAt: "2024-01-02T00:00:00.000Z"
  },
  {
    id: 18,
    name: "Early Adopter",
    description: "Join during the first month",
    icon: "🚀",
    category: "special",
    tier: "gold",
    pointValue: 100,
    rarity: "epic",
    criteria: { type: "early_adopter", value: true },
    isEarned: false,
    earnedAt: null
  }
];

const MOCK_ALL_ACHIEVEMENTS = [
  {
    id: 1,
    name: "Expense Tracker Novice",
    description: "Log your first 25 expenses",
    icon: "📱",
    category: "expense_tracking",
    targetValue: 25,
    criteriaType: "expense_count",
    pointReward: 20,
    currentProgress: 25,
    isCompleted: true,
    completedAt: "2024-01-05T00:00:00.000Z",
    progressPercentage: 100
  },
  {
    id: 2,
    name: "Expense Tracker Expert",
    description: "Log 250 expenses",
    icon: "📊",
    category: "expense_tracking",
    targetValue: 250,
    criteriaType: "expense_count",
    pointReward: 100,
    currentProgress: 150,
    isCompleted: false,
    completedAt: null,
    progressPercentage: 60
  },
  {
    id: 3,
    name: "Expense Tracker Legend",
    description: "Log 1000 expenses",
    icon: "🏅",
    category: "expense_tracking",
    targetValue: 1000,
    criteriaType: "expense_count",
    pointReward: 500,
    currentProgress: 150,
    isCompleted: false,
    completedAt: null,
    progressPercentage: 15
  },
  {
    id: 4,
    name: "Budget Builder",
    description: "Create your first budget",
    icon: "🏗️",
    category: "budgeting",
    targetValue: 1,
    criteriaType: "budget_count",
    pointReward: 15,
    currentProgress: 0,
    isCompleted: false,
    completedAt: null,
    progressPercentage: 0
  },
  {
    id: 6,
    name: "Consistency Champion",
    description: "Track expenses for 60 consecutive days",
    icon: "🎖️",
    category: "consistency",
    targetValue: 60,
    criteriaType: "current_streak",
    pointReward: 200,
    currentProgress: 7,
    isCompleted: false,
    completedAt: null,
    progressPercentage: 11.67
  }
];

const MOCK_LEADERBOARD = {
  leaderboard: [
    {
      rank: 1,
      userId: 5,
      username: "TopUser",
      totalPoints: 1200,
      level: 13,
      badgeCount: 15,
      avatar: null
    },
    {
      rank: 2,
      userId: 3,
      username: "SecondPlace",
      totalPoints: 950,
      level: 10,
      badgeCount: 12,
      avatar: null
    },
    {
      rank: 3,
      userId: 1,
      username: "Alice",
      totalPoints: 450,
      level: 5,
      badgeCount: 3,
      avatar: null
    },
    {
      rank: 4,
      userId: 7,
      username: "FourthUser",
      totalPoints: 320,
      level: 4,
      badgeCount: 5,
      avatar: null
    }
  ],
  currentUserRank: 3,
  totalUsers: 25
};

const MOCK_POINT_HISTORY = [
  {
    id: 1,
    userId: 1,
    points: 25,
    reason: "badge_earned",
    description: "Earned badge: Getting Consistent",
    createdAt: "2024-01-07T00:00:00.000Z"
  },
  {
    id: 2,
    userId: 1,
    points: 20,
    reason: "achievement_completed",
    description: "Completed: Expense Tracker Novice",
    createdAt: "2024-01-05T00:00:00.000Z"
  },
  {
    id: 3,
    userId: 1,
    points: 10,
    reason: "badge_earned",
    description: "Earned badge: First Steps",
    createdAt: "2024-01-03T00:00:00.000Z"
  },
  {
    id: 4,
    userId: 1,
    points: 10,
    reason: "streak_milestone",
    description: "10 day streak!",
    createdAt: "2024-01-01T00:00:00.000Z"
  }
];

// Helper: refresh auth immediately (works even mid-test)
async function refreshAuthNow(page) {
  const { token, user } = await loginAndGetToken();

  // update storage now (not just on next navigation)
  await page.evaluate(({ token, user }) => {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("token", token);
  }, { token, user });

  return { token, user };
}

// Helper: click nav link, but if it bounces to login due to jwt expiry,
// refresh token and retry once, then assert final URL.
async function clickNavWithRetry(page, selector, targetHtml) {
  const targetRegex = new RegExp(`/${targetHtml.replace(".", "\\.")}(\\?|#|$)`);
  const loginRegex = /\/login\.html(\?|#|$)/;

  // ensure token is as fresh as possible before navigating
  await refreshAuthNow(page);

  await page.click(selector);

  // wait until we land on either target or login
  await page.waitForURL((url) => {
    const u = url.toString();
    return targetRegex.test(u) || loginRegex.test(u);
  }, { timeout: 15000 });

  // if bounced -> refresh + hard navigate to target once
  if (loginRegex.test(page.url())) {
    await refreshAuthNow(page);
    await page.goto(`${BASE_URL}/${targetHtml}`, { waitUntil: "domcontentloaded" });
  }

  await expect(page).toHaveURL(targetRegex);
}

test.describe('Badges & Achievements Page', () => {

  test.beforeEach(async ({ page }) => {
    // Inject fake user + token into localStorage
    await page.addInitScript(({ user, token }) => {
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);

      // Override SPA auth checks if any
      if (window.isAuthenticated) window.isAuthenticated = () => true;

      // Prevent redirect to login page
      const originalAssign = window.location.assign;
      window.location.assign = (url) => {
        if (url.includes('login.html')) return;
        originalAssign.call(window.location, url);
      };
    }, {
      user: MOCK_USER,
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3NzA3MDg3OTQsImV4cCI6MTc3MTMxMzU5NH0.1zzfWtVKDuwuAVOH-BtkRmlKZDsCudsSf566HDWsOwE'
    });

    // Mock all gamification API endpoints
    await page.route('**/gamification/profile', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_GAMIFICATION_PROFILE)
      });
    });

    await page.route('**/gamification/badges', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_ALL_BADGES)
      });
    });

    await page.route('**/gamification/achievements', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_ALL_ACHIEVEMENTS)
      });
    });

    await page.route('**/gamification/leaderboard*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_LEADERBOARD)
      });
    });

    await page.route('**/gamification/points/history*', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POINT_HISTORY)
      });
    });

    await page.route('**/profile/preferences', route => {
      const method = route.request().method();
      if (method === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ theme: 'light' })
        });
      } else if (method === 'PUT') {
        const body = route.request().postDataJSON();
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ theme: body.theme || 'dark' })
        });
      }
    });

    await page.route('**/*', async (route) => {
    const req = route.request();
    const url = req.url();

    // Only intercept calls to our app server
    if (!url.startsWith(BASE_URL)) return route.continue();

    const { pathname } = new URL(url);

    // Allow normal navigation + static assets to load
    if (/\.(html|css|js|map|png|jpg|jpeg|svg|ico|webm|woff2?|ttf)$/i.test(pathname)) {
      return route.continue();
    }

    // Keep your intended mocked endpoints (duplicate here so this works even if this route runs first)
    if (pathname === '/gamification/profile') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_GAMIFICATION_PROFILE) });
    }
    if (pathname === '/gamification/badges') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ALL_BADGES) });
    }
    if (pathname === '/gamification/achievements') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ALL_ACHIEVEMENTS) });
    }
    if (pathname === '/gamification/leaderboard') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEADERBOARD) });
    }
    if (pathname === '/gamification/points/history') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_POINT_HISTORY) });
    }

    if (pathname === '/profile/preferences') {
      const method = req.method();
      if (method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ theme: 'light' }) });
      }
      if (method === 'PUT') {
        let body = {};
        try { body = req.postDataJSON(); } catch {}
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ theme: body.theme || 'dark' }) });
      }
    }

    // Everything else (unmocked API calls) — return harmless JSON so the server never logs auth errors
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({}),
    });
  });

      await page.goto(`${BASE_URL}/badges.html`);
    });

    // =========================================================
    // HEADER & STATS TESTS
    // =========================================================

  test('should load gamification stats correctly in header', async ({ page }) => {
    await page.waitForSelector('#userLevel');
    
    // Wait for the actual values to be populated (not just the elements to exist)
    await page.waitForFunction(
      () => {
        const level = document.getElementById('userLevel')?.textContent;
        const points = document.getElementById('totalPoints')?.textContent;
        const streak = document.getElementById('currentStreak')?.textContent;
        return level !== '1' && level !== '' && 
              points !== '0' && points !== '' && 
              streak !== '0' && streak !== '';
      },
      { timeout: 5000 }
    );
    
    expect(await page.textContent('#userLevel')).toBe('5');
    expect(await page.textContent('#totalPoints')).toBe('450');
    expect(await page.textContent('#currentStreak')).toBe('7');
  });
  
  test('should display level progress bar correctly', async ({ page }) => {
    await page.waitForSelector('#levelProgressBar');
    
    const progressWidth = await page.getAttribute('#levelProgressBar', 'style');
    expect(progressWidth).toContain('50%');
    
    const progressText = await page.textContent('#levelProgressText');
    expect(progressText).toContain('50');
    expect(progressText).toContain('100');
  });



  // =========================================================
  // TAB SWITCHING TESTS
  // =========================================================

  test('should switch to achievements tab when clicked', async ({ page }) => {
    await page.waitForSelector('.tab[data-tab="achievements"]');
    
    const achievementsTab = page.locator('.tab[data-tab="achievements"]');
    await achievementsTab.click();
    
    await page.waitForSelector('#achievementsTab.active');
    expect(await page.locator('#achievementsTab').getAttribute('class')).toContain('active');
    expect(await achievementsTab.getAttribute('class')).toContain('active');
  });

  test('should switch to leaderboard tab when clicked', async ({ page }) => {
    await page.waitForSelector('.tab[data-tab="leaderboard"]');
    
    const leaderboardTab = page.locator('.tab[data-tab="leaderboard"]');
    await leaderboardTab.click();
    
    await page.waitForSelector('#leaderboardTab.active');
    expect(await page.locator('#leaderboardTab').getAttribute('class')).toContain('active');
    expect(await leaderboardTab.getAttribute('class')).toContain('active');
  });

  test('should return to badges tab when clicked', async ({ page }) => {
    // First switch away
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForTimeout(200);
    
    // Then switch back
    await page.click('.tab[data-tab="badges"]');
    await page.waitForSelector('#badgesTab.active');
    
    expect(await page.locator('#badgesTab').getAttribute('class')).toContain('active');
  });

  // =========================================================
  // BADGES TAB TESTS
  // =========================================================

  test('should load and display all badge categories', async ({ page }) => {
    await page.waitForSelector('.badge-category');
    
    const categories = await page.locator('.badge-category').count();
    expect(categories).toBe(5); // streak, savings, budget, milestone, special
  });

  test('should display badges in correct categories', async ({ page }) => {
    await page.waitForSelector('.badges-grid[data-category="streak"]');
    
    const streakBadges = await page.locator('.badges-grid[data-category="streak"] .badge-card').count();
    expect(streakBadges).toBeGreaterThan(0);
    
    const savingsBadges = await page.locator('.badges-grid[data-category="savings"] .badge-card').count();
    expect(savingsBadges).toBeGreaterThan(0);
  });

  test('should show earned badges with earned styling', async ({ page }) => {
    await page.waitForSelector('.badge-card.earned');
    
    const earnedBadges = await page.locator('.badge-card.earned').count();
    expect(earnedBadges).toBeGreaterThan(0);
  });

  test('should show locked badges with locked styling', async ({ page }) => {
    await page.waitForSelector('.badge-card.locked');
    
    const lockedBadges = await page.locator('.badge-card.locked').count();
    expect(lockedBadges).toBeGreaterThan(0);
  });

  test('should display badge details (icon, name, description, points)', async ({ page }) => {
    await page.waitForSelector('.badge-card');
    
    const firstBadge = page.locator('.badge-card').first();
    
    expect(await firstBadge.locator('.badge-icon').textContent()).toBeTruthy();
    expect(await firstBadge.locator('.badge-name').textContent()).toBeTruthy();
    expect(await firstBadge.locator('.badge-description').textContent()).toBeTruthy();
    expect(await firstBadge.locator('.badge-points').textContent()).toContain('+');
  });

  test('should show tier tags on badges', async ({ page }) => {
    await page.waitForSelector('.badge-tier-tag');
    
    const tierTag = page.locator('.badge-tier-tag').first();
    const tierText = await tierTag.textContent();
    
    expect(['bronze', 'silver', 'gold', 'platinum', 'diamond']).toContain(tierText);
  });

  test('should show earned date on earned badges', async ({ page }) => {
    await page.waitForSelector('.badge-card.earned .badge-earned-date');
    
    const earnedDate = await page.locator('.badge-card.earned .badge-earned-date').first().textContent();
    expect(earnedDate).toContain('Earned');
  });

  // =========================================================
  // BADGE FILTERING TESTS
  // =========================================================

  test('should filter badges to show only earned badges', async ({ page }) => {
    await page.waitForSelector('.filter-btn[data-filter="earned"]');
    
    await page.click('.filter-btn[data-filter="earned"]');
    await page.waitForTimeout(300);
    
    const visibleEarnedBadges = await page.locator('.badge-card.earned:visible').count();
    const visibleLockedBadges = await page.locator('.badge-card.locked:visible').count();
    
    expect(visibleEarnedBadges).toBeGreaterThan(0);
    expect(visibleLockedBadges).toBe(0);
  });

  test('should filter badges to show only locked badges', async ({ page }) => {
    await page.waitForSelector('.filter-btn[data-filter="locked"]');
    
    await page.click('.filter-btn[data-filter="locked"]');
    await page.waitForTimeout(300);
    
    const visibleEarnedBadges = await page.locator('.badge-card.earned:visible').count();
    const visibleLockedBadges = await page.locator('.badge-card.locked:visible').count();
    
    expect(visibleEarnedBadges).toBe(0);
    expect(visibleLockedBadges).toBeGreaterThan(0);
  });

  test('should show all badges when "all" filter is selected', async ({ page }) => {
    // First filter to earned
    await page.click('.filter-btn[data-filter="earned"]');
    await page.waitForTimeout(200);
    
    // Then switch back to all
    await page.click('.filter-btn[data-filter="all"]');
    await page.waitForTimeout(300);
    
    const visibleBadges = await page.locator('.badge-card:visible').count();
    expect(visibleBadges).toBe(MOCK_ALL_BADGES.length);
  });

  test('should update active filter button styling', async ({ page }) => {
    await page.waitForSelector('.filter-btn[data-filter="earned"]');
    
    await page.click('.filter-btn[data-filter="earned"]');
    
    const earnedBtn = page.locator('.filter-btn[data-filter="earned"]');
    expect(await earnedBtn.getAttribute('class')).toContain('active');
    
    const allBtn = page.locator('.filter-btn[data-filter="all"]');
    expect(await allBtn.getAttribute('class')).not.toContain('active');
  });

  // =========================================================
  // BADGE MODAL TESTS
  // =========================================================

  test('should open badge detail modal when badge is clicked', async ({ page }) => {
    await page.waitForSelector('.badge-card');
    
    await page.locator('.badge-card').first().click();
    
    await page.waitForSelector('#badgeModal.show');
    expect(await page.isVisible('#badgeModal')).toBe(true);
  });

  test('should display correct badge details in modal', async ({ page }) => {
    await page.waitForSelector('.badge-card');
    
    const firstBadgeName = await page.locator('.badge-card .badge-name').first().textContent();
    await page.locator('.badge-card').first().click();
    
    await page.waitForSelector('#badgeModal.show');
    
    expect(await page.textContent('#modalBadgeName')).toBe(firstBadgeName);
    expect(await page.textContent('#modalBadgeIcon')).toBeTruthy();
    expect(await page.textContent('#modalBadgeDescription')).toBeTruthy();
    expect(await page.textContent('#modalBadgePoints')).toBeTruthy();
    expect(await page.textContent('#modalBadgeRarity')).toBeTruthy();
  });

  test('should show earned status in modal for earned badges', async ({ page }) => {
    await page.waitForSelector('.badge-card.earned');
    
    await page.locator('.badge-card.earned').first().click();
    await page.waitForSelector('#badgeModal.show');
    
    const statusText = await page.textContent('#modalBadgeStatus');
    expect(statusText).toContain('✅ Earned');
  });

  test('should show unlock criteria in modal for locked badges', async ({ page }) => {
    await page.waitForSelector('.badge-card.locked');
    
    await page.locator('.badge-card.locked').first().click();
    await page.waitForSelector('#badgeModal.show');
    
    const statusText = await page.textContent('#modalBadgeStatus');
    expect(statusText).toContain('🔒');
  });

  test('should close badge modal when close button is clicked', async ({ page }) => {
    await page.waitForSelector('.badge-card');
    await page.locator('.badge-card').first().click();
    await page.waitForSelector('#badgeModal.show');
    
    await page.click('#closeBadgeModal');
    await page.waitForTimeout(200);
    
    expect(await page.locator('#badgeModal').getAttribute('class')).not.toContain('show');
  });

test('should close badge modal when clicking outside modal content', async ({ page }) => {
  await page.waitForSelector('.badge-card');
  await page.locator('.badge-card').first().click();
  await page.waitForSelector('#badgeModal.show');
  
  // Click on the modal backdrop (not the content)
  await page.locator('#badgeModal').click({ position: { x: 5, y: 5 } });
  
  // Wait a bit longer for the animation
  await page.waitForTimeout(500);
  
  const modalClass = await page.locator('#badgeModal').getAttribute('class');
  expect(modalClass).not.toContain('show');
});
  // =========================================================
  // ACHIEVEMENTS TAB TESTS
  // =========================================================

  test('should display all achievements with progress', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('#achievementsList .achievement-card');
    
    const achievementCount = await page.locator('.achievement-card').count();
    expect(achievementCount).toBe(MOCK_ALL_ACHIEVEMENTS.length);
  });

  test('should show achievement details (icon, name, description, points)', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-card');
    
    const firstAchievement = page.locator('.achievement-card').first();
    
    expect(await firstAchievement.locator('.achievement-icon').textContent()).toBeTruthy();
    expect(await firstAchievement.locator('.achievement-name').textContent()).toBeTruthy();
    expect(await firstAchievement.locator('.achievement-description').textContent()).toBeTruthy();
    expect(await firstAchievement.locator('.achievement-points').textContent()).toContain('pts');
  });

  test('should display achievement progress bar correctly', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-progress-bar');
    
    const progressBar = page.locator('.achievement-card').first().locator('.achievement-progress-fill');
    const progressWidth = await progressBar.getAttribute('style');
    
    expect(progressWidth).toContain('width');
    expect(progressWidth).toContain('%');
  });

  test('should show progress text with current/target values', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-progress-text');
    
    const progressText = await page.locator('.achievement-progress-text').first().textContent();
    expect(progressText).toMatch(/\d+\s*\/\s*\d+/); // Should match "X / Y" pattern
  });

  test('should mark completed achievements with completed styling', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-card.completed');
    
    const completedAchievements = await page.locator('.achievement-card.completed').count();
    expect(completedAchievements).toBeGreaterThan(0);
  });

  test('should show completion date for completed achievements', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-card.completed .achievement-status.completed');
    
    const statusText = await page.locator('.achievement-card.completed .achievement-status.completed').first().textContent();
    expect(statusText).toContain('✅ Completed');
  });

  test('should show in-progress status for incomplete achievements', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-status.in-progress');
    
    const inProgressStatus = await page.locator('.achievement-status.in-progress').first().textContent();
    expect(inProgressStatus).toContain('%');
    expect(inProgressStatus).toContain('Complete');
  });

  test('should show correct progress percentage for partial achievements', async ({ page }) => {
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('.achievement-card');
    
    // Find the achievement with 60% progress (Expense Tracker Expert: 150/250)
    const expertAchievement = page.locator('.achievement-card').filter({ hasText: 'Expense Tracker Expert' });
    const progressText = await expertAchievement.locator('.achievement-progress-text').textContent();
    
    expect(progressText).toContain('150');
    expect(progressText).toContain('250');
  });

  // =========================================================
  // LEADERBOARD TAB TESTS
  // =========================================================

  test('should display leaderboard entries', async ({ page }) => {
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('#leaderboardList .leaderboard-entry');
    
    const entryCount = await page.locator('.leaderboard-entry').count();
    expect(entryCount).toBe(MOCK_LEADERBOARD.leaderboard.length);
  });


  test('should display leaderboard entry details (rank, username, level, points, badges)', async ({ page }) => {
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('.leaderboard-entry');
    
    const firstEntry = page.locator('.leaderboard-entry').first();
    
    expect(await firstEntry.locator('.entry-rank').textContent()).toContain('#1');
    expect(await firstEntry.locator('.entry-username').textContent()).toBeTruthy();
    expect(await firstEntry.locator('.entry-stats').textContent()).toContain('Level');
    expect(await firstEntry.locator('.entry-stats').textContent()).toContain('badges');
    expect(await firstEntry.locator('.entry-points').textContent()).toContain('pts');
  });

  test('should highlight top 3 entries with special styling', async ({ page }) => {
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('.leaderboard-entry.top-3');
    
    const top3Entries = await page.locator('.leaderboard-entry.top-3').count();
    expect(top3Entries).toBe(3);
  });

  test('should display correct rank numbers in order', async ({ page }) => {
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('.leaderboard-entry');
    
    const ranks = await page.locator('.entry-rank').allTextContents();
    expect(ranks[0]).toContain('#1');
    expect(ranks[1]).toContain('#2');
    expect(ranks[2]).toContain('#3');
    expect(ranks[3]).toContain('#4');
  });

  test('should display user avatars or initials', async ({ page }) => {
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('.entry-avatar');
    
    const avatars = await page.locator('.entry-avatar').count();
    expect(avatars).toBeGreaterThan(0);
  });

  // =========================================================
  // THEME TOGGLE TESTS
  // =========================================================

  test('should toggle theme when theme button is clicked', async ({ page }) => {
    await page.waitForSelector('#themeToggle');
    
    const initialTheme = await page.getAttribute('html', 'data-theme');
    await page.click('#themeToggle');
    
    await page.waitForFunction(
      (initial) => document.documentElement.getAttribute('data-theme') !== initial,
      initialTheme
    );
    
    const newTheme = await page.getAttribute('html', 'data-theme');
    expect(newTheme).toBe('dark');
  });

  // =========================================================
  // ERROR HANDLING TESTS
  // =========================================================

  test('should handle empty achievements list gracefully', async ({ page }) => {
    await page.route('**/gamification/achievements', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([])
      });
    });
    
    await page.reload();
    await page.click('.tab[data-tab="achievements"]');
    await page.waitForSelector('#achievementsList');
    
    const listText = await page.textContent('#achievementsList');
    expect(listText).toContain('No achievements');
  });

  test('should handle API error for gamification profile', async ({ page }) => {
    await page.route('**/gamification/profile', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });
    
    await page.reload();
    await page.waitForSelector('.toast.show', { timeout: 5000 });
    
    const toastText = await page.textContent('.toast');
    expect(toastText).toContain('Failed to load profile');
  });

  test('should handle API error for badges', async ({ page }) => {
    await page.route('**/gamification/badges', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });
    
    await page.reload();
    await page.waitForSelector('.toast.show', { timeout: 5000 });
    
    const toastText = await page.textContent('.toast');
    expect(toastText).toContain('Failed to load badges');
  });

  test('should handle API error for leaderboard', async ({ page }) => {
    await page.route('**/gamification/leaderboard*', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });
    
    await page.reload();
    await page.click('.tab[data-tab="leaderboard"]');
    await page.waitForSelector('.toast.show', { timeout: 5000 });
    
    const toastText = await page.textContent('.toast');
    expect(toastText).toContain('Failed to load leaderboard');
  });

  // =========================================================
  // NAVIGATION TESTS
  // =========================================================

  test('should navigate to dashboard when dashboard link is clicked', async ({ page }) => {
    await page.click('a[href="dashboard.html"]');
    await page.waitForURL('**/dashboard.html');
    expect(page.url()).toContain('dashboard.html');
  });

  test('should navigate to profile when profile link is clicked', async ({ page }) => {
    await page.click('a[href="profile.html"]');
    await page.waitForURL('**/profile.html');
    expect(page.url()).toContain('profile.html');
  });

  // =========================================================
  // USER INFO DISPLAY TESTS
  // =========================================================

  test('should display user name in navbar', async ({ page }) => {
    await page.waitForSelector('#userName');
    expect(await page.textContent('#userName')).toBe('Alice');
  });

  test('should display user avatar or initials in navbar', async ({ page }) => {
    await page.waitForSelector('#userAvatar');
    const avatarContent = await page.textContent('#userAvatar');
    expect(avatarContent).toBeTruthy();
  });

});