const express = require('express');
const router = express.Router();
const NotificationSetting = require('../models/NotificationSetting.model');
const { authenticateToken } = require('../middleware/auth.middleware');

function toResponse(s) {
  // canonical response
  const canonical = {
    enabled: !!s.enabled,
    thresholdPct: Number(s.thresholdPct ?? 80),
    browserEnabled: !!s.browserEnabled,
    filterMode: String(s.filterMode || 'ALL'), // ALL | SELECTED
    selectedCategoryIds: Array.isArray(s.selectedCategoryIds) ? s.selectedCategoryIds : [],
  };

  // legacy aliases (for old page)
  const legacy = {
    pushAlerts: canonical.browserEnabled,
    threshold: canonical.thresholdPct,
    allCategories: canonical.filterMode === 'ALL',
    selectedCategories: canonical.selectedCategoryIds,
  };

  return { ...canonical, ...legacy };
}

// GET /api/notification-settings/settings
router.get('/settings', authenticateToken, async (req, res) => {
  const existing = await NotificationSetting.findByUserId(req.user.id);

  if (!existing) {
    const created = await NotificationSetting.createOrUpdate(req.user.id, {});
    return res.json(toResponse(created));
  }

  res.json(toResponse(existing));
});

// PUT /api/notification-settings/settings
router.put('/settings', authenticateToken, async (req, res) => {
  // Accept both new + legacy payload shapes
  const saved = await NotificationSetting.createOrUpdate(req.user.id, req.body);
  res.json({ success: true, data: toResponse(saved) });
});

// POST /api/notification-settings/initialize
router.post('/initialize', authenticateToken, async (req, res) => {
  const existing = await NotificationSetting.findByUserId(req.user.id);
  if (existing) return res.json({ success: true, data: toResponse(existing) });

  const created = await NotificationSetting.createOrUpdate(req.user.id, {});
  res.json({ success: true, data: toResponse(created) });
});

module.exports = router;
