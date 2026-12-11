const prisma = require('./prismaClient');
const { Prisma } = require('@prisma/client');

// Get all expenses for a user (exclude soft-deleted)
module.exports.getUserExpenses = async function getUserExpenses(userId) {
  return prisma.expense.findMany({
    where: { userId, deletedAt: null },
    orderBy: { date: 'desc' },
    include: { category: true },
  });
};

// Create expense
module.exports.createExpense = async function createExpense(
  userId,
  categoryId,
  amount,
  description,
  date
) {
  return prisma.expense.create({
    data: {
      userId,
      categoryId,
      amount: amount.toString(),
      description,
      date,
    },
  });
};

// Find expense by ID (even if soft-deleted)
module.exports.findExpenseById = async function findExpenseById(id) {
  const numericId = Number(id);
  if (!numericId || isNaN(numericId)) return null;

  return prisma.expense.findUnique({
    where: { id: numericId },
    include: { category: true },
  });
};



// Update expense
module.exports.updateExpense = async function updateExpense(id, data) {
  return prisma.expense.update({
    where: { id: Number(id) },
    data: {
      category: { connect: { id: Number(data.categoryId) } },
      amount: new Prisma.Decimal(data.amount),
      description: data.description ?? null,
      date: new Date(data.date),
    },
  });
};

// Soft-delete expense
module.exports.deleteExpense = async function deleteExpense(id) {
  return prisma.expense.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
};

// Recover soft-deleted expense
module.exports.recoverExpense = async function recoverExpense(id) {
  return prisma.expense.update({
    where: { id },
    data: { deletedAt: null },
  });
};

// Get deleted expenses with pagination
module.exports.getDeletedExpenses = async function getDeletedExpenses(userId, page = 1, limit = 10) {
  const skip = (page - 1) * limit;

  const total = await prisma.expense.count({
    where: { userId, deletedAt: { not: null } },
  });

  const expenses = await prisma.expense.findMany({
    where: { userId, deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
    skip,
    take: limit,
    include: { category: true },
  });

  return {
    expenses,
    pagination: {
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
    },
  };
};

// Hard delete ALL soft-deleted expenses for a user
module.exports.hardDeleteAllDeletedExpenses = async function hardDeleteAllDeletedExpenses(userId) {
  const result = await prisma.expense.deleteMany({
    where: {
      userId,
      deletedAt: { not: null },
    },
  });

  return result.count; // return number of deleted records
};

// Recover ALL soft-deleted expenses for a user
module.exports.recoverAllDeletedExpenses = async function recoverAllDeletedExpenses(userId) {
  const result = await prisma.expense.updateMany({
    where: {
      userId,
      deletedAt: { not: null },
    },
    data: {
      deletedAt: null,
    },
  });

  return result.count; // return how many were recovered
};
