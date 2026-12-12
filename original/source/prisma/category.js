const prisma = require("../src/models/prismaClient");

async function run() {
  console.log("Seeding Categories...");

  const defaultCategories = [
    { name: "Food", colorHex: "#FF5733" },
    { name: "Transport", colorHex: "#33A1FF" },
    { name: "Entertainment", colorHex: "#9D33FF" },
    { name: "Utilities", colorHex: "#FFC300" },
    { name: "Shopping", colorHex: "#33FF85" },
  ];

  const users = await prisma.user.findMany();

  for (const user of users) {
    for (const cat of defaultCategories) {
      await prisma.category.upsert({
        where: {
          userId_name: {
            userId: user.id,
            name: cat.name
          }
        },
        update: {},
        create: {
          name: cat.name,
          colorHex: cat.colorHex,
          userId: user.id
        }
      });
    }
  }

  console.log("Categories inserted successfully.");
}

module.exports = { run };
