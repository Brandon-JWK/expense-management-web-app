// src/routers/preferencesRoutes.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const UserProfileModel = require('../models/userProfile');

// GET /profile/preferences
router.get('/', authenticateToken, async (req, res) => {
  try {
    const preferences = await UserProfileModel.getPreferences(req.user.id);
    res.json(preferences);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /profile/preferences
router.put('/', authenticateToken, async (req, res) => {
  try {
    const updatedPreferences = await UserProfileModel.updatePreferences(req.user.id, req.body);
    res.json({ success: true, message: 'Preferences updated', preferences: updatedPreferences });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
