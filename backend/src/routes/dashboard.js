const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');
const CareRecord = require('../models/CareRecord');
const Alert = require('../models/Alert');
const Staff = require('../models/Staff');
const { protect } = require('../middleware/auth');

// GET /api/dashboard
router.get('/', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalResidents,
      residentsStable,
      residentsNeedAttention,
      residentsCritical,
      totalStaff,
      todayRecords,
      pendingAlerts,
      recentRecords
    ] = await Promise.all([
      Resident.countDocuments({ isActive: true }),
      Resident.countDocuments({ isActive: true, status: 'Stable' }),
      Resident.countDocuments({ isActive: true, status: 'Needs Attention' }),
      Resident.countDocuments({ isActive: true, status: 'Critical' }),
      Staff.countDocuments({ isActive: true }),
      CareRecord.countDocuments({ timestamp: { $gte: today } }),
      Alert.countDocuments({ status: 'active' }),
      CareRecord.find()
        .populate('residentId', 'name roomNumber')
        .populate('staffId', 'name')
        .sort({ timestamp: -1 })
        .limit(5)
    ]);

    res.json({
      totalResidents,
      residentsStable,
      residentsNeedAttention,
      residentsCritical,
      totalStaff,
      todayRecords,
      pendingAlerts,
      recentRecords
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;