const prisma = require('./prismaClient');
const { Prisma } = require('@prisma/client');

// Calculate progress
async function calculateProgress(userId, budget) {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);

  switch (budget.period) {
    case "daily":
      start.setHours(0,0,0,0);
      end.setHours(23,59,59,999);
      break;
    case "weekly":
      const day = now.getDay();
      const diff = (day + 6) % 7;
      start.setDate(now.getDate() - diff);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      break;
    case "yearly":
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  }

  const spendScope = (process.env.BUDGET_SPEND_SCOPE || "PERIOD").toUpperCase(); // PERIOD | ALL_TIME

  const where = {
    userId,
    categoryId: budget.categoryId,
    deletedAt: null,
  };

  if (spendScope !== "ALL_TIME") {
    where.date = { gte: start, lte: end };
  }

  const agg = await prisma.expense.aggregate({
    where,
    _sum: { amount: true },
  });

  const spent = Number(agg._sum.amount || 0);
  const limit = Number(budget.limitAmount);

  return {
    spent,
    progress: Math.min(spent / limit, 2),
    isExceeded: spent > limit
  };
}

// Get all budgets for a user
module.exports.getBudgets = async function (userId) {
  const budgets = await prisma.budget.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { id: "asc" }
  });

  // Add computed fields (progress, spent)
  const enriched = [];
  for (const b of budgets) {
    enriched.push({
      ...b,
      ...(await calculateProgress(userId, b))
    });
  }

  return enriched;
};

// Create budget
module.exports.createBudget = async function (userId, categoryId, limitAmount, period) {
  try {
    return await prisma.budget.create({
      data: {
        userId,
        categoryId,
        limitAmount: new Prisma.Decimal(limitAmount),
        period,
      }
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw new Error("Budget already exists for this category.");
    }
    throw err;
  }
};

// Find budget by ID
module.exports.findBudgetById = async function (id) {
  return prisma.budget.findUnique({ where: { id } });
};

// Update budget
module.exports.updateBudget = async function (id, data) {
  if (data.limitAmount) {
    data.limitAmount = new Prisma.Decimal(data.limitAmount);
  }

  return prisma.budget.update({ where: { id }, data });
};

module.exports.deleteBudget = async function (id) {
  return prisma.budget.delete({ where: { id } });
};

// Insights
module.exports.getBudgetInsights = async function (userId) {
  const budgets = await this.getBudgets(userId);

  const totalLimit = budgets.reduce((s, b) => s + Number(b.limitAmount), 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);

  return {
    totalLimit,
    totalSpent,
    remaining: totalLimit - totalSpent,
    utilisation: totalLimit ? totalSpent / totalLimit : 0,
  };
};
