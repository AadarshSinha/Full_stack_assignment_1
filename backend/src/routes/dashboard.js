const express = require('express');
const { db } = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', authenticate, (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    // Base filter: employees see only their own data
    const userFilter = role === 'employee' ? 'WHERE e.user_id = ?' : '';
    const userParams = role === 'employee' ? [userId] : [];

    // Total expenses count & amount by status
    const statusBreakdown = db.prepare(`
      SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
      FROM expenses e ${userFilter}
      GROUP BY status
    `).all(...userParams);

    const summary = { pending: { count: 0, total: 0 }, approved: { count: 0, total: 0 }, rejected: { count: 0, total: 0 } };
    for (const row of statusBreakdown) {
      summary[row.status] = { count: row.count, total: row.total };
    }

    // Category breakdown
    const categoryBreakdown = db.prepare(`
      SELECT c.name as category, COUNT(*) as count, COALESCE(SUM(e.amount), 0) as total
      FROM expenses e JOIN categories c ON e.category_id = c.id
      ${userFilter}
      GROUP BY c.name ORDER BY total DESC
    `).all(...userParams);

    // Monthly trend (last 6 months)
    const monthlyTrend = db.prepare(`
      SELECT strftime('%Y-%m', expense_date) as month, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
      FROM expenses e ${userFilter}
      ${userFilter ? 'AND' : 'WHERE'} expense_date >= date('now', '-6 months')
      GROUP BY month ORDER BY month
    `).all(...userParams);

    // Recent expenses
    const recentExpenses = db.prepare(`
      SELECT e.*, u.name as user_name, c.name as category_name
      FROM expenses e JOIN users u ON e.user_id = u.id JOIN categories c ON e.category_id = c.id
      ${userFilter}
      ORDER BY e.created_at DESC LIMIT 5
    `).all(...userParams);

    const stats = { summary, categoryBreakdown, monthlyTrend, recentExpenses };

    // Admin/manager extras
    if (role === 'admin' || role === 'manager') {
      stats.pendingApprovals = db.prepare(
        "SELECT COUNT(*) as count FROM expenses WHERE status = 'pending'"
      ).get().count;

      stats.topSpenders = db.prepare(`
        SELECT u.name, u.email, COUNT(*) as expense_count, COALESCE(SUM(e.amount), 0) as total_amount
        FROM expenses e JOIN users u ON e.user_id = u.id
        GROUP BY u.id ORDER BY total_amount DESC LIMIT 5
      `).all();
    }

    if (role === 'admin') {
      stats.userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    }

    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
