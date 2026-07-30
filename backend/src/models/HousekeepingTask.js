const mongoose = require('mongoose');

const HousekeepingTaskSchema = new mongoose.Schema({
  residentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resident',
    required: true
  },
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff',
    required: true
  },
  taskType: {
    type: String,
    enum: ['room_clean', 'laundry', 'bed_change', 'bathroom_clean', 'maintenance_request', 'general'],
    required: true
  },
  status: {
    type: String,
    enum: ['completed', 'pending', 'in_progress'],
    default: 'completed'
  },
  notes: { type: String, default: '' },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low'
  },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('HousekeepingTask', HousekeepingTaskSchema);