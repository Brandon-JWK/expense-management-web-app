const express = require('express');
const router = express.Router();
const {
  getBudgets,
  createBudget,
  findBudgetById,
  updateBudget,
  deleteBudget,
} = require('../models/Budget.model');
const { authenticateToken } = require('../middleware/auth.middleware');
const { evaluateBudgetNotifications } = require('../services/notification.service');

// Get budgets
router.get('/', authenticateToken, (req, res, next) => {
  getBudgets(req.user.id)
    .then((budgets) => res.status(200).json(budgets))
    .catch(next);
});

// Create budget
router.post('/', authenticateToken, (req, res, next) => {
  const { categoryId, limitAmount, period } = req.body;

  createBudget(
    req.user.id,
    parseInt(categoryId),
    parseFloat(limitAmount),
    period
  )
    .then((budget) => res.status(201).json(budget))
    .then(async (budget) => {
      try { await evaluateBudgetNotifications(req.user.id); } catch {}
      res.status(201).json(budget);
    })
    .catch(next);
});

// Update budget
router.put('/:id', authenticateToken, (req, res, next) => {
  const id = parseInt(req.params.id);

  findBudgetById(id)
    .then((budget) => {
      if (!budget || budget.userId !== req.user.id) {
        return res.status(404).json({ error: 'Budget not found' });
      }
      return updateBudget(id, req.body);
    })
    .then((updated) => res.status(200).json(updated))
    .then(async (updated) => {
      try { await evaluateBudgetNotifications(req.user.id); } catch {}
      res.status(200).json(updated);
    })
    .catch(next);
});

// Delete budget
router.delete('/:id', authenticateToken, (req, res, next) => {
  const id = parseInt(req.params.id);

  findBudgetById(id)
    .then((budget) => {
      if (!budget || budget.userId !== req.user.id) {
        return res.status(404).json({ error: 'Budget not found' });
      }
      return deleteBudget(id);
    })
    .then(() => res.status(200).json({ message: 'Budget deleted' }))
    .then(async () => {
      try { await evaluateBudgetNotifications(req.user.id); } catch {}
      res.status(200).json({ message: 'Budget deleted' });
    })
    .catch(next);
});

module.exports = router;
