const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const { protect, adminOnly } = require('../middleware/auth');

// GET all audit logs (admin only)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { limit = 50, action, staffId } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (staffId) filter.staffId = staffId;

    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .populate('staffId', 'name role');

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET audit logs for a specific entity
router.get('/entity/:entityId', protect, adminOnly, async (req, res) => {
  try {
    const logs = await AuditLog.find({ entityId: req.params.entityId })
      .sort({ timestamp: -1 })
      .populate('staffId', 'name role');
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;