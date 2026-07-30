const express = require('express');
const router = express.Router();
const CareRecord = require('../models/CareRecord');
const Alert = require('../models/Alert');
const { protect } = require('../middleware/auth');

// GET all care records (with optional resident filter)
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.query.residentId) filter.residentId = req.query.residentId;
    if (req.query.type) filter.type = req.query.type;

    const records = await CareRecord.find(filter)
      .populate('residentId', 'name roomNumber')
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single care record
router.get('/:id', protect, async (req, res) => {
  try {
    const record = await CareRecord.findById(req.params.id)
      .populate('residentId', 'name roomNumber')
      .populate('staffId', 'name role');
    if (!record) return res.status(404).json({ message: 'Care record not found' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create care record
router.post('/', protect, async (req, res) => {
  try {
    const log = require('../middleware/audit');
    const record = await CareRecord.create({ ...req.body, staffId: req.user._id });

    if (req.body.type === 'incident') {
      await Alert.create({
        recordId: record._id,
        residentId: req.body.residentId,
        type: 'incident',
        message: `Incident recorded: ${req.body.notes.substring(0, 80)}`,
        severity: 'high',
        status: 'active'
      });
    }

    await log('CREATE_CARE_RECORD', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'CareRecord',
      entityId: record._id.toString(),
      details: `Recorded ${req.body.type} care for resident`,
      ipAddress: req.ip
    });

    const populated = await record.populate([
      { path: 'residentId', select: 'name roomNumber' },
      { path: 'staffId', select: 'name role' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update care record
router.put('/:id', protect, async (req, res) => {
  try {
    const record = await CareRecord.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('residentId', 'name roomNumber')
      .populate('staffId', 'name role');
    if (!record) return res.status(404).json({ message: 'Care record not found' });
    res.json(record);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE care record
router.delete('/:id', protect, async (req, res) => {
  try {
    const record = await CareRecord.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Care record not found' });
    res.json({ message: 'Care record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;