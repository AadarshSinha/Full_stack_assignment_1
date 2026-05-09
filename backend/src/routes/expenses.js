const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { db } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/expenses — list with filters
router.get(
  '/',
  authenticate,
  [
    query('status').optional().isIn(['pending', 'approved', 'rejected']),
    query('category_id').optional().isInt(),
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { status, category_id, start_date, end_date } = req.query;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      let where = [];
      let params = [];

      // Employees see only their own; managers/admins see all
      if (req.user.role === 'employee') {
        where.push('e.user_id = ?');
        params.push(req.user.id);
      }

      if (status) { where.push('e.status = ?'); params.push(status); }
      if (category_id) { where.push('e.category_id = ?'); params.push(category_id); }
      if (start_date) { where.push('e.expense_date >= ?'); params.push(start_date); }
      if (end_date) { where.push('e.expense_date <= ?'); params.push(end_date); }

      const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

      const total = db.prepare(
        `SELECT COUNT(*) as count FROM expenses e ${whereClause}`
      ).get(...params).count;

      const expenses = db.prepare(`
        SELECT e.*, u.name as user_name, u.email as user_email, c.name as category_name,
               a.name as approver_name
        FROM expenses e
        JOIN users u ON e.user_id = u.id
        JOIN categories c ON e.category_id = c.id
        LEFT JOIN users a ON e.approved_by = a.id
        ${whereClause}
        ORDER BY e.created_at DESC
        LIMIT ? OFFSET ?
      `).all(...params, limit, offset);

      res.json({ expenses, total, page, limit, totalPages: Math.ceil(total / limit) });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/expenses/:id
router.get('/:id', authenticate, param('id').isInt(), (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const expense = db.prepare(`
      SELECT e.*, u.name as user_name, u.email as user_email, c.name as category_name,
             a.name as approver_name
      FROM expenses e
      JOIN users u ON e.user_id = u.id
      JOIN categories c ON e.category_id = c.id
      LEFT JOIN users a ON e.approved_by = a.id
      WHERE e.id = ?
    `).get(req.params.id);

    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    // Employees can only view their own
    if (req.user.role === 'employee' && expense.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ expense });
  } catch (err) {
    next(err);
  }
});

// POST /api/expenses
router.post(
  '/',
  authenticate,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3-letter code'),
    body('category_id').isInt().withMessage('Category ID is required'),
    body('expense_date').isISO8601().withMessage('Valid expense date is required'),
    body('description').optional().trim(),
    body('receipt_url').optional().trim().isURL(),
  ],
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const { title, amount, currency = 'USD', category_id, expense_date, description, receipt_url } = req.body;

      // Verify category exists
      const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
      if (!category) return res.status(400).json({ error: 'Invalid category' });

      const result = db.prepare(`
        INSERT INTO expenses (user_id, category_id, title, description, amount, currency, receipt_url, expense_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(req.user.id, category_id, title, description || null, amount, currency, receipt_url || null, expense_date);

      const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json({ expense });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/expenses/:id
router.put(
  '/:id',
  authenticate,
  [
    param('id').isInt(),
    body('title').optional().trim().notEmpty(),
    body('amount').optional().isFloat({ gt: 0 }),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    body('category_id').optional().isInt(),
    body('expense_date').optional().isISO8601(),
    body('description').optional().trim(),
    body('receipt_url').optional().trim(),
  ],
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

      const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });

      if (expense.user_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own expenses' });
      }
      if (expense.status !== 'pending') {
        return res.status(400).json({ error: 'Only pending expenses can be edited' });
      }

      const fields = ['title', 'amount', 'currency', 'category_id', 'expense_date', 'description', 'receipt_url'];
      const updates = [];
      const values = [];

      for (const field of fields) {
        if (req.body[field] !== undefined) {
          updates.push(`${field} = ?`);
          values.push(req.body[field]);
        }
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(req.params.id);

      db.prepare(`UPDATE expenses SET ${updates.join(', ')} WHERE id = ?`).run(...values);

      const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
      res.json({ expense: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/expenses/:id
router.delete('/:id', authenticate, param('id').isInt(), (req, res, next) => {
  try {
    const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    // Only owner can delete, and only if pending (admins can delete any)
    if (req.user.role !== 'admin' && expense.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (req.user.role !== 'admin' && expense.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending expenses can be deleted' });
    }

    db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
    res.json({ message: 'Expense deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/expenses/:id/approve
router.put(
  '/:id/approve',
  authenticate,
  authorize('manager', 'admin'),
  param('id').isInt(),
  (req, res, next) => {
    try {
      const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });
      if (expense.status !== 'pending') {
        return res.status(400).json({ error: 'Only pending expenses can be approved' });
      }

      db.prepare(`
        UPDATE expenses SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(req.user.id, req.params.id);

      const updated = db.prepare(`
        SELECT e.*, u.name as user_name, c.name as category_name
        FROM expenses e JOIN users u ON e.user_id = u.id JOIN categories c ON e.category_id = c.id
        WHERE e.id = ?
      `).get(req.params.id);

      res.json({ expense: updated });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/expenses/:id/reject
router.put(
  '/:id/reject',
  authenticate,
  authorize('manager', 'admin'),
  [
    param('id').isInt(),
    body('reason').optional().trim(),
  ],
  (req, res, next) => {
    try {
      const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });
      if (expense.status !== 'pending') {
        return res.status(400).json({ error: 'Only pending expenses can be rejected' });
      }

      db.prepare(`
        UPDATE expenses SET status = 'rejected', approved_by = ?, approved_at = CURRENT_TIMESTAMP,
        rejection_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(req.user.id, req.body.reason || null, req.params.id);

      const updated = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
      res.json({ expense: updated });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
