const express = require('express');
const router = express.Router();
const HousekeepingTask = require('../models/HousekeepingTask');
const { protect } = require('../middleware/auth');

// GET all housekeeping tasks
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.query.residentId) filter.residentId = req.query.residentId;
    if (req.query.status) filter.status = req.query.status;

    const tasks = await HousekeepingTask.find(filter)
      .populate('residentId', 'name roomNumber')
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 })
      .limit(50);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create task
router.post('/', protect, async (req, res) => {
  try {
    const task = await HousekeepingTask.create({
      ...req.body,
      staffId: req.user._id
    });
    const populated = await task.populate([
      { path: 'residentId', select: 'name roomNumber' },
      { path: 'staffId', select: 'name role' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update task status
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await HousekeepingTask.findByIdAndUpdate(
      req.params.id, req.body, { new: true }
    ).populate('residentId', 'name roomNumber').populate('staffId', 'name role');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE task
router.delete('/:id', protect, async (req, res) => {
  try {
    await HousekeepingTask.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;