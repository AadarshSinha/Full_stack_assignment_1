const express = require('express');
const { body, validationResult } = require('express-validator');
const { db } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories
router.get('/', authenticate, (req, res, next) => {
  try {
    const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// POST /api/categories (admin only)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('description').optional().trim(),
  ],
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { name, description } = req.body;

      const existing = db.prepare('SELECT id FROM categories WHERE name = ?').get(name);
      if (existing) return res.status(409).json({ error: 'Category already exists' });

      const result = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(name, description || null);
      const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);

      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
