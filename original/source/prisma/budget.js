const prisma = require("../src/models/prismaClient");

async function run() {
  console.log("Seeding Budgets...");

  const budgetTemplate = [
    { category: "Food", limitAmount: "200", period: "monthly" },
    { category: "Transport", limitAmount: "80", period: "monthly" },
    { category: "Entertainment", limitAmount: "120", period: "monthly" },
  ];

  const users = await prisma.user.findMany({ select: { id: true } });

  for (const user of users) {
    const categories = await prisma.category.findMany({
      where: { userId: user.id },
      select: { id: true, name: true },
    });

    const rows = budgetTemplate
      .map((b) => {
        const cat = categories.find((c) => c.name === b.category);
        if (!cat) return null;
        return {
          userId: user.id,
          categoryId: cat.id,
          limitAmount: b.limitAmount, // string is safest for Decimal
          period: b.period,
        };
      })
      .filter(Boolean);

    if (rows.length) {
      await prisma.budget.createMany({
        data: rows,
        skipDuplicates: true, // relies on @@unique([userId, categoryId])
      });
    }
  }

  console.log("Budgets inserted successfully.");
}

module.exports = { run };