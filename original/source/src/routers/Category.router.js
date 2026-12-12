const express = require('express');
const router = express.Router();
const {
  getUserCategories,
  createCategory,
  findCategoryById,
  updateCategory,
  deleteCategory
} = require('../models/Category.model');
const { authenticateToken } = require('../middleware/auth.middleware');

// Get categories for logged-in user
router.get('/', authenticateToken, (req, res, next) => {
  getUserCategories(req.user.id)
    .then((categories) => res.status(200).json(categories))
    .catch(next);
});

// Create category
router.post('/', authenticateToken, (req, res, next) => {
  const { name, colorHex } = req.body;

  createCategory(req.user.id, name, colorHex || '#000000')
    .then((category) => res.status(201).json(category))
    .catch(next);
});

// Update category
router.put("/:id", authenticateToken, async (req, res) => {
  const id = Number(req.params.id);
  const { name, colorHex } = req.body;

  try {
    const existing = await findCategoryById(id);
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: "Category not found." });
    }

    const updated = await updateCategory(id, req.user.id, name, colorHex);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete category
router.delete('/:id', authenticateToken, (req, res, next) => {
  const id = parseInt(req.params.id);

  findCategoryById(id)
    .then((category) => {
      if (!category || category.userId !== req.user.id) {
        return res.status(404).json({ error: 'Category not found' });
      }
      return deleteCategory(id);
    })
    .then(() => res.status(200).json({ message: 'Category deleted' }))
    .catch(next);
});

module.exports = router;
