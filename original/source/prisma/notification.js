const prisma = require("../src/models/prismaClient");

async function run() {
  console.log("Seeding Notifications...");

  const users = await prisma.user.findMany();

  for (const user of users) {
    // Upsert ensures only one NotificationSetting per user
    await prisma.notificationSetting.upsert({
      where: { userId: user.id }, // unique constraint
      update: {
        thresholdPct: 80,
        browserEnabled: true,
        emailEnabled: false,
        filterMode: "ALL",
        selectedCategoryIds: [], // optional: updates existing row
      },
      create: {
        userId: user.id,
        thresholdPct: 80,
        browserEnabled: true,
        emailEnabled: false,
        filterMode: "ALL",
        selectedCategoryIds: [],
      }
    });
  }

  console.log("Notifications inserted successfully.");
}

module.exports = { run };

