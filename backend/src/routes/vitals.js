const express = require('express');
const router = express.Router();
const VitalSigns = require('../models/VitalSigns');
const { protect, medicalOnly } = require('../middleware/auth');

// GET vitals for a resident
router.get('/:residentId', protect, async (req, res) => {
  try {
    const vitals = await VitalSigns.find({ residentId: req.params.residentId })
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 })
      .limit(30);
    res.json(vitals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET latest vitals for a resident
router.get('/:residentId/latest', protect, async (req, res) => {
  try {
    const vitals = await VitalSigns.findOne({ residentId: req.params.residentId })
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 });
    res.json(vitals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST record vitals
router.post('/', protect, async (req, res) => {
  try {
    const vitals = await VitalSigns.create({
      ...req.body,
      staffId: req.user._id
    });
    const populated = await vitals.populate('staffId', 'name role');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE vitals record
router.delete('/:id', protect, medicalOnly, async (req, res) => {
  try {
    await VitalSigns.findByIdAndDelete(req.params.id);
    res.json({ message: 'Vitals record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;