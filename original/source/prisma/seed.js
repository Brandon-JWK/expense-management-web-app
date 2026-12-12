const prisma = require("../src/models/prismaClient");
const bcrypt = require("bcrypt");

const categorySeed = require("./category");
const expenseSeed = require("./expense");
const budgetSeed = require("./budget");
const notificationSeed = require("./notification");

// Seed Persons
const persons = [
  { email: "alice@example.com", name: "Alice" },
  { email: "bob@example.com", name: "Bob" },
  { email: "carol@example.com", name: "Carol" },
  { email: "dave@example.com", name: "Dave" },
  { email: "eve@example.com", name: "Eve" },
  { email: "frank@example.com", name: "Frank" },
  { email: "grace@example.com", name: "Grace" },
  { email: "heidi@example.com", name: "Heidi" },
  { email: "ivan@example.com", name: "Ivan" },
  { email: "judy@example.com", name: "Judy" },
  { email: "mallory@example.com", name: "Mallory" },
  { email: "oscar@example.com", name: "Oscar" },
  { email: "peggy@example.com", name: "Peggy" },
  { email: "trent@example.com", name: "Trent" },
  { email: "victor@example.com", name: "Victor" },
  { email: "walter@example.com", name: "Walter" },
  { email: "xavier@example.com", name: "Xavier" },
  { email: "yvonne@example.com", name: "Yvonne" },
  { email: "zara@example.com", name: "Zara" },
  { email: "leo@example.com", name: "Leo" },
];

// Users
const users = persons.map((person) => ({
  email: person.email,
  name: person.name,
  password: `${person.name}123`,
}));

function generateExpensesForUser(userId, categories, count = 10) {
  const expenses = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const expenseDate = new Date(now);
    expenseDate.setDate(expenseDate.getDate() - daysAgo);

    const amount = Math.floor(Math.random() * 200) + 5;
    const category = categories[Math.floor(Math.random() * categories.length)];

    expenses.push({
      userId,
      categoryId: category.id,
      amount,
      description: "Seed expense",
      date: expenseDate,
    });
  }

  return expenses;
}

async function main() {
  console.log("Starting seed process...\n");

  // 1️⃣ Persons
  await prisma.person.createMany({
    data: persons,
    skipDuplicates: true,
  });

  // 2️⃣ Users
  const usersWithHashedPasswords = await Promise.all(
    users.map(async (user) => ({
      email: user.email,
      name: user.name,
      password: await bcrypt.hash(user.password, 10),
    })),
  );

  for (const user of usersWithHashedPasswords) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: user,
    });
  }

  // 3️⃣ Base seeds
  await categorySeed.run();
  await expenseSeed.run();
  await budgetSeed.run();
  await notificationSeed.run();

  // 4️⃣ Per-user data
  const allUsers = await prisma.user.findMany({ select: { id: true } });

  for (const user of allUsers) {
    await prisma.budgetAlert.create({
      data: {
        userId: user.id,
        enabled: Math.random() > 0.3,
        threshold: Math.random() > 0.5 ? 80 : 90,
      },
    });

    const userCategories = await prisma.category.findMany({
      where: { userId: user.id },
    });

    // ✅ FIXED: upsert instead of create
    for (const category of userCategories) {
      const budgetAmount = Math.floor(Math.random() * 2000) + 500;

      await prisma.budget.upsert({
        where: {
          userId_categoryId: {
            userId: user.id,
            categoryId: category.id,
          },
        },
        update: {},
        create: {
          userId: user.id,
          categoryId: category.id,
          limitAmount: budgetAmount,
          period: "monthly",
        },
      });
    }

    const expenses = generateExpensesForUser(user.id, userCategories, 10);
    await prisma.expense.createMany({ data: expenses });
  }

  // 5️⃣ Something model
  await prisma.something.createMany({
    data: [{ name: "Seed 1" }, { name: "Seed 2" }],
    skipDuplicates: true,
  });

  console.log("Seed completed successfully");
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (e) => {
    console.error("Seed error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
