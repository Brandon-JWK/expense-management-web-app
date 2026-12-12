const prisma = require("../src/models/prismaClient");

async function run() {
  console.log("Seeding Expenses...");

  const expensesTemplate = [
    {
      userEmail: "alice@example.com",
      category: "Food",
      amount: 12.5,
      description: "chicken rice",
    },
    {
      userEmail: "alice@example.com",
      category: "Transport",
      amount: 3.0,
      description: "MRT to school",
    },
    {
      userEmail: "alice@example.com",
      category: "Entertainment",
      amount: 25.0,
      description: "Movie tickets",
    },
    {
      userEmail: "alice@example.com",
      category: "Utilities",
      amount: 60.0,
      description: "Monthly electricity bill",
    },
    {
      userEmail: "alice@example.com",
      category: "Shopping",
      amount: 45.0,
      description: "Shirts",
    },
    {
      userEmail: "bob@example.com",
      category: "Transport",
      amount: 1.5,
      description: "Bus fare to school",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 5.2,
      description: "Kopi + kaya toast",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 8.9,
      description: "Ban mian",
    },
    {
      userEmail: "bob@example.com",
      category: "Shopping",
      amount: 120.0,
      description: "New shoes",
    },
    {
      userEmail: "bob@example.com",
      category: "Entertainment",
      amount: 15.0,
      description: "Arcade games",
    },
    {
      userEmail: "bob@example.com",
      category: "Entertainment",
      amount: 40.0,
      description: "Concert ticket",
    },
    {
      userEmail: "bob@example.com",
      category: "Transport",
      amount: 2.0,
      description: "MRT to home",
    },
    {
      userEmail: "bob@example.com",
      category: "Utilities",
      amount: 30.0,
      description: "Mobile data top-up",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 13.5,
      description: "McDonald's lunch",
    },
    {
      userEmail: "bob@example.com",
      category: "Shopping",
      amount: 18.0,
      description: "Water bottle",
    },
    {
      userEmail: "bob@example.com",
      category: "Transport",
      amount: 1.5,
      description: "Bus to mall",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 6.8,
      description: "Chicken pau + drink",
    },
    {
      userEmail: "bob@example.com",
      category: "Entertainment",
      amount: 12.0,
      description: "Netflix",
    },
    {
      userEmail: "bob@example.com",
      category: "Utilities",
      amount: 55.0,
      description: "Electricity bill",
    },
    {
      userEmail: "bob@example.com",
      category: "Shopping",
      amount: 250.0,
      description: "Gaming mouse + keyboard",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 4.5,
      description: "Milo peng",
    },
    {
      userEmail: "bob@example.com",
      category: "Transport",
      amount: 3.0,
      description: "GrabShare",
    },
    {
      userEmail: "bob@example.com",
      category: "Food",
      amount: 9.5,
      description: "Fishball noodles",
    },
  ];

  for (const e of expensesTemplate) {
    const user = await prisma.user.findUnique({
      where: { email: e.userEmail },
    });

    if (!user) {
      console.warn(`User not found: ${e.userEmail}`);
      continue;
    }

    const category = await prisma.category.findFirst({
      where: { name: e.category, userId: user.id },
    });
    if (!category) {
      console.warn(`Category not found for ${e.userEmail}: ${e.category}`);
      continue;
    }

    function randomPastDate() {
      const daysAgo = Math.floor(Math.random() * 60);
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      d.setHours(Math.floor(Math.random() * 24));
      d.setMinutes(Math.floor(Math.random() * 60));
      d.setSeconds(Math.floor(Math.random() * 60));
      return d;
    }

    await prisma.expense.create({
      data: {
        userId: user.id,
        categoryId: category.id,
        amount: e.amount,
        description: e.description || "",
        date: randomPastDate(),
      },
    });
  }
  console.log("Expenses inserted successfully.");
}

module.exports = { run };
