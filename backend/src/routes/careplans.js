const express = require('express');
const router = express.Router();
const CarePlan = require('../models/CarePlan');
const { protect, adminOnly } = require('../middleware/auth');

// GET care plan for a resident
router.get('/:residentId', protect, async (req, res) => {
  try {
    const plan = await CarePlan.findOne({ residentId: req.params.residentId })
      .populate('createdBy', 'name role');
    if (!plan) return res.status(404).json({ message: 'No care plan found' });
    res.json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create care plan
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const existing = await CarePlan.findOne({ residentId: req.body.residentId });
    if (existing) return res.status(400).json({ message: 'Care plan already exists' });
    const plan = await CarePlan.create({ ...req.body, createdBy: req.user._id });
    const populated = await plan.populate('createdBy', 'name role');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT update care plan
router.put('/:residentId', protect, adminOnly, async (req, res) => {
  try {
    const plan = await CarePlan.findOneAndUpdate(
      { residentId: req.params.residentId },
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name role');
    if (!plan) return res.status(404).json({ message: 'Care plan not found' });
    res.json(plan);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST add task to care plan
router.post('/:residentId/tasks', protect, adminOnly, async (req, res) => {
  try {
    const plan = await CarePlan.findOne({ residentId: req.params.residentId });
    if (!plan) return res.status(404).json({ message: 'Care plan not found' });
    plan.tasks.push(req.body);
    await plan.save();
    res.json(plan);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE task from care plan
router.delete('/:residentId/tasks/:taskId', protect, adminOnly, async (req, res) => {
  try {
    const plan = await CarePlan.findOne({ residentId: req.params.residentId });
    if (!plan) return res.status(404).json({ message: 'Care plan not found' });
    plan.tasks = plan.tasks.filter(t => t._id.toString() !== req.params.taskId);
    await plan.save();
    res.json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;