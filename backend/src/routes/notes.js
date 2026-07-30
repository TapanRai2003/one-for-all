const express = require('express');
const router = express.Router();
const ClinicalNote = require('../models/ClinicalNote');
const { protect } = require('../middleware/auth');

// GET all notes for a resident
router.get('/:residentId', protect, async (req, res) => {
  try {
    const notes = await ClinicalNote.find({ residentId: req.params.residentId })
      .populate('staffId', 'name role')
      .sort({ timestamp: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create note
router.post('/', protect, async (req, res) => {
  try {
    const note = await ClinicalNote.create({
      ...req.body,
      staffId: req.user._id
    });
    const populated = await note.populate('staffId', 'name role');
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE note
router.delete('/:id', protect, async (req, res) => {
  try {
    await ClinicalNote.findByIdAndDelete(req.params.id);
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;