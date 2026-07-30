const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');
const CareRecord = require('../models/CareRecord');
const CarePlan = require('../models/CarePlan');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    const residents = await Resident.find({ isActive: true });

    const complianceData = await Promise.all(residents.map(async (resident) => {
      const todayRecords = await CareRecord.find({
        residentId: resident._id,
        timestamp: { $gte: today }
      }).populate('staffId', 'name');

      const carePlan = await CarePlan.findOne({ residentId: resident._id });
      const scheduledTasks = carePlan?.tasks?.filter(t => t.isActive) || [];

      const activeAlerts = await Alert.countDocuments({
        residentId: resident._id,
        status: 'active'
      });

      const completedTypes = [...new Set(todayRecords.map(r => r.type))];
      const requiredTypes = [...new Set(scheduledTasks.map(t => t.category))];
      const compliance = requiredTypes.length > 0
        ? Math.round((completedTypes.filter(t => requiredTypes.includes(t)).length / requiredTypes.length) * 100)
        : todayRecords.length > 0 ? 100 : 0;

      const sortedRecords = todayRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      const lastRecord = sortedRecords[0];
      const hoursSinceLastCare = lastRecord
        ? Math.round((now - new Date(lastRecord.timestamp)) / (1000 * 60 * 60) * 10) / 10
        : null;

      let status = 'good';
      if (compliance < 50 || activeAlerts > 0) status = 'critical';
      else if (compliance < 80 || hoursSinceLastCare > 3) status = 'warning';

      return {
        resident,
        todayRecords: todayRecords.length,
        scheduledTasks: scheduledTasks.length,
        completedTasks: completedTypes.length,
        compliance,
        activeAlerts,
        hoursSinceLastCare,
        lastCareTime: lastRecord?.timestamp || null,
        lastCareBy: lastRecord?.staffId?.name || null,
        status
      };
    }));

    complianceData.sort((a, b) => a.compliance - b.compliance);

    const summary = {
      total: residents.length,
      critical: complianceData.filter(d => d.status === 'critical').length,
      warning: complianceData.filter(d => d.status === 'warning').length,
      good: complianceData.filter(d => d.status === 'good').length,
      averageCompliance: Math.round(
        complianceData.reduce((sum, d) => sum + d.compliance, 0) / residents.length
      )
    };

    res.json({ summary, residents: complianceData, generatedAt: now });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;