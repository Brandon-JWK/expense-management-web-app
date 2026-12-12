const express = require('express');
const BudgetAlert = require('../models/BudgetAlert.model');
const { authenticateToken } = require('../middleware/auth.middleware'); 
const router = express.Router();

// Get budget alert settings
router.get('/settings', authenticateToken, async (req, res) => { 
  try {
    console.log('GET /api/budget-alerts/settings - User:', req.user.id);
    
    const settings = await BudgetAlert.findByUserId(req.user.id);
    
    if (!settings) {
      return res.json({ 
        enabled: false, 
        threshold: 80 
      });
    }
    
    res.json({
      id: settings.id,
      userId: settings.userId,
      enabled: settings.enabled,
      threshold: parseFloat(settings.threshold),
      createdAt: settings.createdAt,
      updatedAt: settings.updatedAt
    });
  } catch (error) {
    console.error('Error fetching budget alerts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch budget alerts',
      message: error.message 
    });
  }
});

// Update budget alert settings
router.put('/settings', authenticateToken, async (req, res) => {
  try {
    console.log('PUT /api/budget-alerts/settings - User:', req.user.id);
    console.log('Request body:', req.body);
    
    const { enabled, threshold } = req.body;
    
    // Validate threshold
    if (threshold !== undefined && (threshold < 0 || threshold > 100)) {
      return res.status(400).json({ 
        error: 'Threshold must be between 0 and 100' 
      });
    }
    
    const settings = await BudgetAlert.createOrUpdate(req.user.id, {
      enabled,
      threshold
    });
    
    res.json({
      success: true,
      data: settings,
      message: 'Budget alert settings saved successfully'
    });
  } catch (error) {
    console.error('Error updating budget alerts:', error);
    res.status(500).json({ 
      error: 'Failed to update budget alerts',
      message: error.message 
    });
  }
});

// Check budget status
router.get('/check/:budgetLimit', authenticateToken, async (req, res) => {
  try {
    console.log('GET /api/budget-alerts/check - User:', req.user.id);
    
    const budgetLimit = parseFloat(req.params.budgetLimit);
    const currentSpending = parseFloat(req.query.current) || 0;
    
    if (isNaN(budgetLimit) || budgetLimit <= 0) {
      return res.status(400).json({ 
        error: 'Invalid budget limit' 
      });
    }
    
    const alert = await BudgetAlert.checkBudgetExceeded(
      req.user.id, 
      currentSpending, 
      budgetLimit
    );
    
    res.json({ 
      alert,
      currentSpending,
      budgetLimit,
      percentage: ((currentSpending / budgetLimit) * 100).toFixed(2)
    });
  } catch (error) {
    console.error('Error checking budget:', error);
    res.status(500).json({ 
      error: 'Failed to check budget',
      message: error.message 
    });
  }
});

module.exports = router;