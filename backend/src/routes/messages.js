const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

// GET inbox for logged-in user
router.get('/inbox', protect, async (req, res) => {
  try {
    const messages = await Message.find({ recipientId: req.user._id })
      .populate('senderId', 'name role')
      .sort({ timestamp: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET sent messages
router.get('/sent', protect, async (req, res) => {
  try {
    const messages = await Message.find({ senderId: req.user._id })
      .populate('recipientId', 'name role')
      .sort({ timestamp: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST send message
router.post('/', protect, async (req, res) => {
  try {
    const { recipientId, content } = req.body;
    const message = await Message.create({ senderId: req.user._id, recipientId, content });
    const populated = await message.populate([
      { path: 'senderId', select: 'name role' },
      { path: 'recipientId', select: 'name role' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT mark as read
router.put('/:id/read', protect, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
    res.json(message);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;