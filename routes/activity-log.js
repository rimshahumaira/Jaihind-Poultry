const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireRole } = require('../middleware/auth');
const router = express.Router();

// Get activity log (ADMIN only)
router.get('/', requireRole(['ADMIN']), async (req, res) => {
  try {
    const { action_type, user_id, fromDate, toDate, limit = 100, offset = 0 } = req.query;
    let sql = `SELECT * FROM activity_log WHERE 1=1`;
    const params = [];

    if (action_type) {
      sql += ` AND action_type = ?`;
      params.push(action_type);
    }

    if (user_id) {
      sql += ` AND user_id = ?`;
      params.push(user_id);
    }

    if (fromDate) {
      sql += ` AND DATE(created_at) >= ?`;
      params.push(fromDate);
    }

    if (toDate) {
      sql += ` AND DATE(created_at) <= ?`;
      params.push(toDate);
    }

    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const logs = await db.all(sql, params);

    // Get total count
    let countSql = `SELECT COUNT(*) as count FROM activity_log WHERE 1=1`;
    const countParams = [];
    if (action_type) {
      countSql += ` AND action_type = ?`;
      countParams.push(action_type);
    }
    if (user_id) {
      countSql += ` AND user_id = ?`;
      countParams.push(user_id);
    }
    if (fromDate) {
      countSql += ` AND DATE(created_at) >= ?`;
      countParams.push(fromDate);
    }
    if (toDate) {
      countSql += ` AND DATE(created_at) <= ?`;
      countParams.push(toDate);
    }

    const countResult = await db.get(countSql, countParams);

    res.json({
      logs,
      total: countResult.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get activity summary (ADMIN only)
router.get('/summary', requireRole(['ADMIN']), async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;
    let sql = `
      SELECT
        action_type,
        COUNT(*) as count,
        SUM(amount) as total_amount,
        SUM(quantity) as total_quantity
      FROM activity_log
      WHERE 1=1
    `;
    const params = [];

    if (fromDate) {
      sql += ` AND DATE(created_at) >= ?`;
      params.push(fromDate);
    }

    if (toDate) {
      sql += ` AND DATE(created_at) <= ?`;
      params.push(toDate);
    }

    sql += ` GROUP BY action_type`;

    const summary = await db.all(sql, params);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user activity (ADMIN only)
router.get('/user/:userId', requireRole(['ADMIN']), async (req, res) => {
  try {
    const { limit = 50, offset = 0, fromDate, toDate } = req.query;
    let sql = `SELECT * FROM activity_log WHERE user_id = ?`;
    const params = [req.params.userId];

    if (fromDate) {
      sql += ` AND DATE(created_at) >= ?`;
      params.push(fromDate);
    }

    if (toDate) {
      sql += ` AND DATE(created_at) <= ?`;
      params.push(toDate);
    }

    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const logs = await db.all(sql, params);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Log activity (internal function - called from other routes)
const logActivity = async (actionType, entityType, entityId, details, userId, username, userRole, customerName = null, amount = null, quantity = null, customerId = null) => {
  try {
    const id = uuidv4();
    await db.run(
      `INSERT INTO activity_log (id, action_type, entity_type, entity_id, details, user_id, username, user_role, customer_name, amount, quantity, customer_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, actionType, entityType, entityId, details, userId, username, userRole, customerName, amount, quantity, customerId]
    );
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

module.exports = router;
module.exports.logActivity = logActivity;
