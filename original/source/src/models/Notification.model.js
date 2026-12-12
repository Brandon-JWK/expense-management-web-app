const prisma = require("./prismaClient");

function asInt(x) {
  const n = Number(x);
  if (!Number.isInteger(n)) throw new Error(`Invalid userId/id: ${x}`);
  return n;
}

// GET notifications (supports ?take=)
async function getNotifications(userId, take = 50) {
  const uid = asInt(userId);
  return prisma.notification.findMany({
    where: { userId: uid },
    orderBy: { createdAt: "desc" },
    take: Number(take) || 50,
  });
}

async function getUnreadCount(userId) {
  const uid = asInt(userId);
  return prisma.notification.count({
    where: { userId: uid, readAt: null },
  });
}

async function markAllRead(userId) {
  const uid = asInt(userId);
  return prisma.notification.updateMany({
    where: { userId: uid, readAt: null },
    data: { readAt: new Date() },
  });
}

async function findNotificationById(id) {
  return prisma.notification.findUnique({
    where: { id: asInt(id) },
  });
}

async function markAsRead(id) {
  return prisma.notification.update({
    where: { id: asInt(id) },
    data: { readAt: new Date() },
  });
}

async function deleteNotification(id) {
  return prisma.notification.delete({
    where: { id: asInt(id) },
  });
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markAllRead,
  findNotificationById,
  markAsRead,
  deleteNotification,
};
