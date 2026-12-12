const prisma = require("./prismaClient");

function asInt(x) {
  const n = Number(x);
  if (!Number.isInteger(n)) throw new Error(`Invalid userId: ${x}`);
  return n;
}

class NotificationSetting {
  static async findByUserId(userId) {
    const uid = asInt(userId);
    return prisma.notificationSetting.findUnique({
      where: { userId: uid },
    });
  }

  static async createOrUpdate(userId, data) {
    const uid = asInt(userId);
    const filterMode = (data.filterMode || "ALL").toUpperCase();

    const payload = {
      enabled: data.enabled ?? true,
      thresholdPct: Number(data.thresholdPct ?? 80),
      browserEnabled: data.browserEnabled ?? true,
      emailEnabled: data.emailEnabled ?? false,
      filterMode, // "ALL" | "SELECTED"
      selectedCategoryIds:
        filterMode === "SELECTED" ? (data.selectedCategoryIds ?? []) : null,
      updatedAt: new Date(),
    };

    return prisma.notificationSetting.upsert({
      where: { userId: uid },
      create: { userId: uid, ...payload },
      update: payload,
    });
  }
}

module.exports = NotificationSetting;
