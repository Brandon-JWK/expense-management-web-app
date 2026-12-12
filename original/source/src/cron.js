const cron = require("node-cron");
const prisma = require("./models/prismaClient");

// Run every day at 2:00 AM
cron.schedule("0 2 * * *", async () => {
  const result = await prisma.expense.deleteMany({
    where: {
      deletedAt: {
        lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      },
    },
  });

  console.log(`Hard-deleted ${result.count} old expenses`);
});

//testing
// cron.schedule("* * * * *", async () => {
//   try {
//     const result = await prisma.expense.deleteMany({
//       where: {
//         deletedAt: {
//           lt: new Date(Date.now() - 1 * 60 * 1000), // 1 minute ago for testing
//         },
//       },
//     });

//     console.log(`Hard-deleted ${result.count} old expenses`);
//   } catch (err) {
//     console.error("Failed to purge old deleted expenses:", err);
//   }
// });
