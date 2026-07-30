const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');
const CareRecord = require('../models/CareRecord');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

// GET live monitoring data — all residents with their latest activity
router.get('/', protect, async (req, res) => {
  try {
    const residents = await Resident.find({ isActive: true }).sort({ status: 1, name: 1 });
    const now = new Date();

    const monitoringData = await Promise.all(residents.map(async (resident) => {
      const lastRecord = await CareRecord.findOne({ residentId: resident._id })
        .populate('staffId', 'name')
        .sort({ timestamp: -1 });

      const activeAlerts = await Alert.countDocuments({
        residentId: resident._id,
        status: 'active'
      });

      const recentRecords = await CareRecord.find({ residentId: resident._id })
        .sort({ timestamp: -1 })
        .limit(3)
        .populate('staffId', 'name');

      // Calculate hours since last care
      const hoursSinceLastCare = lastRecord
        ? Math.round((now - new Date(lastRecord.timestamp)) / (1000 * 60 * 60) * 10) / 10
        : null;

      // Risk level calculation
      let riskLevel = 'low';
      if (resident.status === 'Critical') riskLevel = 'critical';
      else if (resident.status === 'Needs Attention') riskLevel = 'high';
      else if (hoursSinceLastCare === null || hoursSinceLastCare > 4) riskLevel = 'high';
      else if (hoursSinceLastCare > 2 || activeAlerts > 0) riskLevel = 'medium';

      return {
        resident,
        lastRecord,
        activeAlerts,
        recentRecords,
        hoursSinceLastCare,
        riskLevel,
        lastSeen: lastRecord?.timestamp || null
      };
    }));

    // Sort by risk level
    const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    monitoringData.sort((a, b) => riskOrder[a.riskLevel] - riskOrder[b.riskLevel]);

    res.json({
      generatedAt: now,
      totalResidents: residents.length,
      criticalCount: monitoringData.filter(d => d.riskLevel === 'critical').length,
      highRiskCount: monitoringData.filter(d => d.riskLevel === 'high').length,
      residents: monitoringData
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;