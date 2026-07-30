const express = require('express');
const router = express.Router();
const Resident = require('../models/Resident');
const { protect, adminOnly } = require('../middleware/auth');
const log = require('../middleware/audit');

// GET all residents
router.get('/', protect, async (req, res) => {
  try {
    const residents = await Resident.find({ isActive: true }).sort({ name: 1 });
    res.json(residents);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single resident
router.get('/:id', protect, async (req, res) => {
  try {
    const resident = await Resident.findById(req.params.id);
    if (!resident) return res.status(404).json({ message: 'Resident not found' });
    res.json(resident);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create resident
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const resident = await Resident.create(req.body);
    await log('CREATE_RESIDENT', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Resident',
      entityId: resident._id.toString(),
      details: `Created resident: ${resident.name}, Room ${resident.roomNumber}`,
      ipAddress: req.ip
    });
    res.status(201).json(resident);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update resident
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const resident = await Resident.findByIdAndUpdate(
      req.params.id, req.body, { new: true, runValidators: true }
    );
    if (!resident) return res.status(404).json({ message: 'Resident not found' });
    await log('UPDATE_RESIDENT', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Resident',
      entityId: resident._id.toString(),
      details: `Updated resident: ${resident.name} — fields: ${Object.keys(req.body).join(', ')}`,
      ipAddress: req.ip
    });
    res.json(resident);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE (soft delete) resident
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const resident = await Resident.findByIdAndUpdate(
      req.params.id, { isActive: false }, { new: true }
    );
    if (!resident) return res.status(404).json({ message: 'Resident not found' });
    await log('DELETE_RESIDENT', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Resident',
      entityId: resident._id.toString(),
      details: `Removed resident: ${resident.name}`,
      ipAddress: req.ip
    });
    res.json({ message: 'Resident removed successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;