const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middleware/auth.middleware");

const {
  getNotifications,
  getUnreadCount,
  markAllRead,
  findNotificationById,
  markAsRead,
  deleteNotification,
} = require("../models/Notification.model");

// Optional (only needed for /notification/evaluate)
const prisma = require("../models/prismaClient");
const NotificationSetting = require("../models/NotificationSetting.model");
const { getBudgets } = require("../models/Budget.model");
const { getUserExpenses } = require("../models/Expense.model");

// GET /notification?take=50
router.get("/", authenticateToken, async (req, res) => {
  try {
    const take = parseInt(req.query.take) || 50;
    const notifs = await getNotifications(req.user.id, take);
    res.json(notifs);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch notifications", message: e.message });
  }
});

// GET /notification/unread-count
router.get("/unread-count", authenticateToken, async (req, res) => {
  try {
    const count = await getUnreadCount(req.user.id);
    res.json({ count });
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch unread count", message: e.message });
  }
});

// PUT /notification/read-all
router.put("/read-all", authenticateToken, async (req, res) => {
  try {
    const result = await markAllRead(req.user.id); // updateMany result
    res.json({ message: "All notifications marked as read", updated: result?.count ?? 0 });
  } catch (e) {
    res.status(500).json({ error: "Failed to mark all read", message: e.message });
  }
});

// PUT /notification/:id/read
router.put("/:id/read", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const notif = await findNotificationById(id);

    if (!notif || notif.userId !== req.user.id) {
      return res.status(404).json({ error: "Notification not found" });
    }

    await markAsRead(id);
    res.json({ message: "Notification marked as read" });
  } catch (e) {
    res.status(500).json({ error: "Failed to mark notification as read", message: e.message });
  }
});

// DELETE /notification/:id
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const notif = await findNotificationById(id);

    if (!notif || notif.userId !== req.user.id) {
      return res.status(404).json({ error: "Notification not found" });
    }

    await deleteNotification(id);
    res.json({ message: "Notification deleted" });
  } catch (e) {
    res.status(500).json({ error: "Failed to delete notification", message: e.message });
  }
});


//POST /notification/evaluate

const { evaluateBudgetNotifications } = require("../services/notification.service");

router.post("/evaluate", authenticateToken, async (req, res) => {
  try {
    const created = await evaluateBudgetNotifications(req.user.id);
    res.json({ created });
  } catch (e) {
    res.status(500).json({ error: "Failed to evaluate notifications", message: e.message });
  }
});

module.exports = router;
