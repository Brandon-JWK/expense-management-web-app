// src/services/notification.service.js
const prisma = require('../models/prismaClient');
const BudgetModel = require('../models/Budget.model');
const CategoryModel = require('../models/Category.model');
const NotificationSetting = require('../models/NotificationSetting.model');
const { sendEmail } = require('./mailer');

function monthKey(date = new Date()) {
  return date.toISOString().slice(0, 7); // YYYY-MM
}

async function createNotificationSafe(data) {
  try {
    return await prisma.notification.create({ data });
  } catch (err) {
    // Prisma unique constraint
    if (err && err.code === 'P2002') return null;
    throw err;
  }
}

async function evaluateBudgetNotifications(userId) {
  const uid = Number(userId);

  // Ensure settings exist
  let settings = await NotificationSetting.findByUserId(uid);
  if (!settings) settings = await NotificationSetting.createOrUpdate(uid, {});

  if (!settings.enabled) return [];

  const threshold = Number(settings.thresholdPct ?? 80);
  const categories = await CategoryModel.getUserCategories(uid);
  const budgets = await BudgetModel.getBudgets(uid); // includes spent per budget period

  const allowed = new Set(
    (settings.filterMode === 'SELECTED'
      ? (settings.selectedCategoryIds || [])
      : categories.map((c) => c.id)
    ).map(Number)
  );

  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { email: true, name: true },
  });

  const mKey = monthKey();
  const created = [];

  for (const b of budgets) {
    const categoryId = Number(b.categoryId);
    if (!allowed.has(categoryId)) continue;

    const limit = Number(b.limitAmount || 0);
    if (!(limit > 0)) continue;

    const spent = Number(b.spent || 0);
    const pct = (spent / limit) * 100;

    if (pct < threshold) continue;

    const catName =
      categories.find((c) => Number(c.id) === categoryId)?.name || 'Category';

    const title = 'Budget Alert';
    const body = `${catName} hit ${pct.toFixed(0)}% of your ${String(b.period).toUpperCase()} budget (threshold ${threshold}%).`;

    // channels we want
    const channels = ['IN_APP'];
    if (settings.emailEnabled) channels.emailEnabled;

    for (const channel of channels) {
      const dedupeKey = `budget:${b.id}:${mKey}:${threshold}:${channel}`;

      const notif = await createNotificationSafe({
        userId: uid,
        categoryId,
        channel,
        title,
        body,
        dedupeKey,
      });

      if (notif) {
        created.push(notif);

        // send email only when we just created the EMAIL record
        if (channel === 'EMAIL' && user?.email) {
          const subject = `[Expense Tracker] ${title}`;
          const text = `${body}\n\n— Expense Tracker`;
          const html = `<p>${body}</p><p>— Expense Tracker</p>`;
          try {
            await sendEmail({ to: user.email, subject, text, html });
          } catch (e) {
            // don't fail the request if email fails
            console.warn('Email send failed:', e.message);
          }
        }
      }
    }
  }

  return created;
}

module.exports = { evaluateBudgetNotifications };
