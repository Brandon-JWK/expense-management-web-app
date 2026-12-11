'use strict';
const Ledger = require('../public/ledger');

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function read(db, userId) {
  const row = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      version: true,
      categories: { orderBy: { id: 'asc' }, select: { id: true, name: true, color: true, icon: true } },
      expenses: { orderBy: { createdAt: 'desc' } },
      budgets: { orderBy: { id: 'asc' } }
    }
  });
  return {
    version: row.version,
    categories: row.categories,
    expenses: row.expenses.map(e => ({
      id: e.id, name: e.name, category: e.categoryId, cents: e.cents,
      date: e.date.toISOString().slice(0, 10), created: e.createdAt.getTime(), deleted: !!e.deletedAt
    })),
    budgets: row.budgets.map(b => ({
      id: b.id, category: b.categoryId, cents: b.cents, period: b.period
    }))
  };
}

// Version check and mutation run under the same database lock. A failed
// validation rolls back the increment. No userId comes from the request body.
async function change(db, userId, expected, operation) {
  if (!Number.isSafeInteger(expected) || expected < 0 || expected > 2147483646) {
    throw new RequestError(400, 'Invalid version.');
  }
  return db.$transaction(async tx => {
    const lock = await tx.user.updateMany({
      where: { id: userId, version: expected }, data: { version: { increment: 1 } }
    });
    if (!lock.count) throw new RequestError(409, 'Changed in another tab. Reload before saving.');
    const before = await read(tx, userId);
    before.version = expected;
    let next;
    try { next = Ledger.change(before, operation); }
    catch (err) { throw new RequestError(400, err.message); }

    const { type, id } = operation;
    const where = { userId_id: { userId, id } };
    const upsert = (table, fields) => table.upsert({
      where, create: { userId, id, ...fields }, update: fields
    });
    if (type === 'expense') {
      const e = next.expenses.find(v => v.id === id);
      await upsert(tx.expense, {
        name: e.name, categoryId: e.category, cents: e.cents, date: new Date(e.date), createdAt: new Date(e.created)
      });
    } else if (type === 'budget') {
      const b = next.budgets.find(v => v.id === id);
      await upsert(tx.budget, { categoryId: b.category, cents: b.cents, period: b.period });
    } else if (type === 'category') {
      const c = next.categories.find(v => v.id === id);
      await upsert(tx.category, { name: c.name, icon: c.icon, color: c.color });
    } else if (type === 'removeBudget') await tx.budget.delete({ where });
    else if (type === 'removeCategory') await tx.category.delete({ where });
    else await tx.expense.update({ where, data: { deletedAt: type === 'trash' ? new Date() : null } });
    return next;
  });
}

module.exports = { read, change, RequestError };
