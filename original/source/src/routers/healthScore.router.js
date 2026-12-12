const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const UserProfileModel = require('../models/userProfile');

// =========================================================
// GET /api/health-score
// =========================================================
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const healthScore = await UserProfileModel.getHealthScore(userId);

    res.status(200).json(healthScore);

  } catch (error) {
    console.error('Health score route error:', error);

    res.status(500).json({
      error: 'Failed to generate health score',
      message: error.message || 'Unexpected server error'
    });
  }
});

module.exports = router;
