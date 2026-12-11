const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireRole } = require('../middleware/auth');
const router = express.Router();

// Get all unread notifications (ADMIN only)
router.get('/unread', requireRole(['ADMIN']), async (req, res) => {
  try {
    const notifications = await db.all(
      `SELECT * FROM notifications WHERE is_read = 0 ORDER BY created_at DESC`
    );
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all notifications with optional filtering (ADMIN only)
router.get('/', requireRole(['ADMIN']), async (req, res) => {
  try {
    const { type, limit = 50, offset = 0 } = req.query;
    let sql = `SELECT * FROM notifications WHERE 1=1`;
    const params = [];

    if (type) {
      sql += ` AND type = ?`;
      params.push(type);
    }

    sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const notifications = await db.all(sql, params);

    // Get total count
    let countSql = `SELECT COUNT(*) as count FROM notifications WHERE 1=1`;
    const countParams = [];
    if (type) {
      countSql += ` AND type = ?`;
      countParams.push(type);
    }
    const countResult = await db.get(countSql, countParams);

    res.json({
      notifications,
      total: countResult.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get unread notification count (ADMIN only)
router.get('/count/unread', requireRole(['ADMIN']), async (req, res) => {
  try {
    const result = await db.get(
      `SELECT COUNT(*) as count FROM notifications WHERE is_read = 0`
    );
    res.json({ unreadCount: result.count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark notification as read (ADMIN only)
router.put('/:id/read', requireRole(['ADMIN']), async (req, res) => {
  try {
    await db.run(
      `UPDATE notifications SET is_read = 1 WHERE id = ?`,
      [req.params.id]
    );
    const notification = await db.get('SELECT * FROM notifications WHERE id = ?', [req.params.id]);
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark all notifications as read (ADMIN only)
router.put('/read-all', requireRole(['ADMIN']), async (req, res) => {
  try {
    await db.run(
      `UPDATE notifications SET is_read = 1 WHERE is_read = 0`
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete notification (ADMIN only)
router.delete('/:id', requireRole(['ADMIN']), async (req, res) => {
  try {
    await db.run(
      `DELETE FROM notifications WHERE id = ?`,
      [req.params.id]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear all notifications (ADMIN only)
router.delete('/', requireRole(['ADMIN']), async (req, res) => {
  try {
    await db.run(`DELETE FROM notifications`);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
