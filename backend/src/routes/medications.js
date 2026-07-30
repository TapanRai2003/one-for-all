const express = require('express');
const router = express.Router();
const Medication = require('../models/Medication');
const Alert = require('../models/Alert');
const { protect, adminOnly } = require('../middleware/auth');

// GET all medications for a resident
router.get('/:residentId', protect, async (req, res) => {
  try {
    const meds = await Medication.find({
      residentId: req.params.residentId,
      isActive: true
    }).populate('doseRecords.administeredBy', 'name');
    res.json(meds);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST add medication
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const med = await Medication.create(req.body);
    res.status(201).json(med);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST record a dose
router.post('/:id/dose', protect, async (req, res) => {
  try {
    const med = await Medication.findById(req.params.id);
    if (!med) return res.status(404).json({ message: 'Medication not found' });

    const dose = {
      ...req.body,
      administeredBy: req.user._id,
      timestamp: new Date()
    };
    med.doseRecords.push(dose);

    // Reduce stock if administered
    if (req.body.status === 'administered') {
      med.stockLevel = Math.max(0, med.stockLevel - 1);
    }

    // Auto-alert if low stock
    if (med.stockLevel <= med.lowStockThreshold) {
      await Alert.create({
        residentId: med.residentId,
        type: 'general',
        message: `Low medication stock: ${med.name} — only ${med.stockLevel} doses remaining`,
        severity: 'medium',
        status: 'active'
      });
    }

    await med.save();
    res.json(med);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update medication
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const med = await Medication.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!med) return res.status(404).json({ message: 'Medication not found' });
    res.json(med);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE medication (soft delete)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Medication.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Medication removed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;