const express = require('express');
const router = express.Router();
const CareRecord = require('../models/CareRecord');
const Resident = require('../models/Resident');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

// GET generate handover report for current shift (last 12 hours)
router.get('/', protect, async (req, res) => {
  try {
    const since = new Date(Date.now() - 12 * 60 * 60 * 1000);

    const records = await CareRecord.find({ timestamp: { $gte: since } })
      .populate('residentId', 'name roomNumber status')
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 });

    const alerts = await Alert.find({ status: 'active' })
      .populate('residentId', 'name roomNumber');

    const residents = await Resident.find({ isActive: true, status: { $ne: 'Stable' } });

    // Group records by resident
    const byResident = {};
    records.forEach(r => {
      const resId = r.residentId?._id?.toString();
      if (!resId) return;
      if (!byResident[resId]) {
        byResident[resId] = {
          resident: r.residentId,
          records: []
        };
      }
      byResident[resId].records.push(r);
    });

    res.json({
      generatedAt: new Date(),
      generatedBy: req.user.name,
      shiftPeriod: { from: since, to: new Date() },
      totalRecords: records.length,
      activeAlerts: alerts.length,
      residentsNeedingAttention: residents.length,
      summary: Object.values(byResident),
      activeAlertsList: alerts
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;