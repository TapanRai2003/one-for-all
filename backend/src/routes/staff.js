const express = require('express');
const router = express.Router();
const Staff = require('../models/Staff');
const { protect, adminOnly } = require('../middleware/auth');
const log = require('../middleware/audit');

// GET all staff
router.get('/', protect, async (req, res) => {
  try {
    const staff = await Staff.find({ isActive: true }).select('-password').sort({ name: 1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single staff member
router.get('/:id', protect, async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id).select('-password');
    if (!staff) return res.status(404).json({ message: 'Staff member not found' });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create new staff member (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const existing = await Staff.findOne({ email: req.body.email });
    if (existing) return res.status(400).json({ message: 'Email already in use' });

    const staff = await Staff.create(req.body);

    await log('CREATE_STAFF', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Staff',
      entityId: staff._id.toString(),
      details: `Created staff member: ${staff.name} (${staff.role})`,
      ipAddress: req.ip
    });

    const result = staff.toObject();
    delete result.password;
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update staff member (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { password, ...updates } = req.body;
    const staff = await Staff.findByIdAndUpdate(
      req.params.id, updates, { new: true }
    ).select('-password');
    if (!staff) return res.status(404).json({ message: 'Staff member not found' });

    await log('UPDATE_STAFF', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Staff',
      entityId: staff._id.toString(),
      details: `Updated staff member: ${staff.name} — fields: ${Object.keys(updates).join(', ')}`,
      ipAddress: req.ip
    });

    res.json(staff);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE (deactivate) staff (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id, { isActive: false }, { new: true }
    );
    if (!staff) return res.status(404).json({ message: 'Staff member not found' });

    await log('DEACTIVATE_STAFF', {
      staffId: req.user._id,
      staffName: req.user.name,
      entity: 'Staff',
      entityId: staff._id.toString(),
      details: `Deactivated staff member: ${staff.name}`,
      ipAddress: req.ip
    });

    res.json({ message: 'Staff member deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;