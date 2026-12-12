// src/models/Category.model.js
const prisma = require('./prismaClient');
const { Prisma } = require('@prisma/client');

// Auto-generate color
function autoColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 65%, 70%)`;
}

// Get all categories for a user
module.exports.getUserCategories = async function (userId) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" }
  });
};

// Create a new category
module.exports.createCategory = async function (userId, name, colorHex) {
  const finalColor = colorHex?.trim() || autoColor(name);

  try {
    return await prisma.category.create({
      data: {
        userId,
        name,
        colorHex: finalColor,
      },
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw new Error("Category already exists.");
    }
    throw err;
  }
};

// Update category
module.exports.updateCategory = async function updateCategory(
  id,
  userId,
  name,
  colorHex
) {
  const finalColor = colorHex?.trim() || autoColor(name);

  try {
    return await prisma.category.update({
      where: { id },
      data: {
        name,
        colorHex: finalColor,
        userId
      }
    });
  } catch (err) {
    if (err.code === "P2002") {
      throw new Error("A category with this name already exists.");
    }
    throw err;
  }
};

// Find category by ID
module.exports.findCategoryById = async function (id) {
  return prisma.category.findUnique({ where: { id } });
};

// Delete category
module.exports.deleteCategory = async function (id) {
  const categoryId = Number(id);

  return prisma.$transaction(async (tx) => {
    await tx.budget.deleteMany({ where: { categoryId } });

    await tx.expense.deleteMany({ where: { categoryId } });

    return tx.category.delete({ where: { id: categoryId } });
  });
};
